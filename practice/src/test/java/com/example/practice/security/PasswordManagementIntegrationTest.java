package com.example.practice.security;

import com.example.practice.Entity.User;
import com.example.practice.Repo.UserRepo;
import com.example.practice.dto.ChangePasswordRequest;
import com.example.practice.dto.LoginRequest;
import com.example.practice.dto.SecurityStatusResponse;
import com.example.practice.dto.SetPasswordRequest;
import com.example.practice.exception.AuthenticationFailedException;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ConflictException;
import com.example.practice.util.PasswordPolicy;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = {
        "app.oauth.success-redirect=http://localhost/success",
        "app.oauth.failure-redirect=http://localhost/failure",
        "app.cors.allowed-origins=http://localhost:5173",
        "spring.mail.username=test@example.com",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
})
class PasswordManagementIntegrationTest {

    @MockitoBean private JavaMailSender javaMailSender;

    @Autowired private UserService userService;
    @Autowired private UserRepo userRepo;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JWTService jwtService;

    private User googleUser;

    @BeforeEach
    void setup() {
        googleUser = new User();
        googleUser.setName("Google Shopkeeper");
        googleUser.setEmail("google-" + java.util.UUID.randomUUID() + "@example.com");
        googleUser.setPassword(null);
        googleUser.setRole(User.Role.USER);
        googleUser.setAuthProvider(User.AuthProvider.GOOGLE);
        googleUser.setGoogleId("google-sub-" + java.util.UUID.randomUUID());
        googleUser.setTokenVersion(0);
        googleUser.setLastGoogleAuthAt(LocalDateTime.now());
        googleUser = userRepo.saveAndFlush(googleUser);

        authenticateAs(googleUser);
    }

    private void authenticateAs(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    @Test
    void googleUserCanSetPasswordLoginWithEmailAndInvalidateOldJwt() {
        SecurityStatusResponse before = userService.getSecurityStatus();
        assertFalse(before.isHasPassword());
        assertTrue(before.isGoogleConnected());
        assertTrue(before.isRecentGoogleAuth());

        // Cannot log in with email/password before setting one
        LoginRequest loginBefore = new LoginRequest();
        loginBefore.setEmail(googleUser.getEmail());
        loginBefore.setPassword("any-password-12345");
        assertThrows(AuthenticationFailedException.class,
                () -> userService.verify(loginBefore, new MockHttpServletResponse()));

        String oldToken = jwtService.generateToken(googleUser);
        assertTrue(jwtService.validateToken(oldToken, googleUser));

        long usersBefore = userRepo.count();
        SetPasswordRequest setReq = new SetPasswordRequest();
        setReq.setNewPassword("my secure shop passphrase!");
        setReq.setConfirmPassword("my secure shop passphrase!");

        SecurityStatusResponse after = userService.setPassword(setReq, new MockHttpServletResponse());
        assertTrue(after.isHasPassword());
        assertTrue(after.isGoogleConnected());

        // No duplicate user created; authProvider stays GOOGLE
        assertEquals(usersBefore, userRepo.count());
        User updated = userRepo.findById(googleUser.getId()).orElseThrow();
        assertEquals(User.AuthProvider.GOOGLE, updated.getAuthProvider());
        assertNotEquals("my secure shop passphrase!", updated.getPassword());
        assertTrue(passwordEncoder.matches("my secure shop passphrase!", updated.getPassword()));
        assertEquals(1, updated.getTokenVersion());

        // Old JWT is invalidated immediately
        assertFalse(jwtService.validateToken(oldToken, updated));

        // Fresh token validates
        String freshToken = jwtService.generateToken(updated);
        assertTrue(jwtService.validateToken(freshToken, updated));

        // Can now log in using email and password
        LoginRequest loginAfter = new LoginRequest();
        loginAfter.setEmail(googleUser.getEmail());
        loginAfter.setPassword("my secure shop passphrase!");
        assertEquals(googleUser.getId(),
                userService.verify(loginAfter, new MockHttpServletResponse()).getUserId());

        // set-password cannot overwrite an existing password
        assertThrows(ConflictException.class,
                () -> userService.setPassword(setReq, new MockHttpServletResponse()));
    }

    @Test
    void setPasswordRequiresRecentGoogleAuthentication() {
        googleUser.setLastGoogleAuthAt(LocalDateTime.now().minusMinutes(30));
        googleUser = userRepo.saveAndFlush(googleUser);
        authenticateAs(googleUser);

        SetPasswordRequest setReq = new SetPasswordRequest();
        setReq.setNewPassword("another valid long passphrase");
        setReq.setConfirmPassword("another valid long passphrase");

        assertThrows(AccessDeniedException.class,
                () -> userService.setPassword(setReq, new MockHttpServletResponse()));
    }

    @Test
    void changePasswordValidatesCurrentRejectsReuseAndInvalidatesOldPasswordAndSessions() {
        googleUser.setPassword(passwordEncoder.encode("initial-very-long-password!"));
        googleUser = userRepo.saveAndFlush(googleUser);
        authenticateAs(googleUser);
        String oldToken = jwtService.generateToken(googleUser);

        // Wrong current password -> 400
        ChangePasswordRequest wrong = new ChangePasswordRequest();
        wrong.setCurrentPassword("wrong-current-password!");
        wrong.setNewPassword("updated-very-long-password!");
        wrong.setConfirmPassword("updated-very-long-password!");
        assertThrows(BadRequestException.class,
                () -> userService.changePassword(wrong, new MockHttpServletResponse()));

        // Reuse current password -> 400
        ChangePasswordRequest reuse = new ChangePasswordRequest();
        reuse.setCurrentPassword("initial-very-long-password!");
        reuse.setNewPassword("initial-very-long-password!");
        reuse.setConfirmPassword("initial-very-long-password!");
        assertThrows(BadRequestException.class,
                () -> userService.changePassword(reuse, new MockHttpServletResponse()));

        // Valid change
        ChangePasswordRequest valid = new ChangePasswordRequest();
        valid.setCurrentPassword("initial-very-long-password!");
        valid.setNewPassword("updated-very-long-password!");
        valid.setConfirmPassword("updated-very-long-password!");
        userService.changePassword(valid, new MockHttpServletResponse());

        User reloaded = userRepo.findById(googleUser.getId()).orElseThrow();
        assertFalse(jwtService.validateToken(oldToken, reloaded));

        // Old password no longer works
        LoginRequest oldLogin = new LoginRequest();
        oldLogin.setEmail(googleUser.getEmail());
        oldLogin.setPassword("initial-very-long-password!");
        assertThrows(AuthenticationFailedException.class,
                () -> userService.verify(oldLogin, new MockHttpServletResponse()));

        // New password works
        LoginRequest newLogin = new LoginRequest();
        newLogin.setEmail(googleUser.getEmail());
        newLogin.setPassword("updated-very-long-password!");
        assertEquals(googleUser.getId(),
                userService.verify(newLogin, new MockHttpServletResponse()).getUserId());
    }

    @Test
    void passwordPolicyEnforcesLengthUtf8BytesCommonDenylistAndMatch() {
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("shortpass", "shortpass"));
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("password12345678", "password12345678"));
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("a".repeat(73), "a".repeat(73)));
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("valid long passphrase one", "different passphrase two"));
        // Spaces and symbols pass cleanly
        PasswordPolicy.validateNewPassword("correct horse battery staple!", "correct horse battery staple!");
    }
}
