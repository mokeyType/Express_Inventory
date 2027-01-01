package com.example.practice.security;

import com.example.practice.Entity.User;
import com.example.practice.Entity.VerificationChallenge;
import com.example.practice.Entity.VerificationPurpose;
import com.example.practice.Entity.VerificationStatus;
import com.example.practice.Repo.UserRepo;
import com.example.practice.Repo.VerificationChallengeRepo;
import com.example.practice.dto.ChangePasswordRequest;
import com.example.practice.dto.LoginRequest;
import com.example.practice.dto.OtpSendResponse;
import com.example.practice.dto.OtpVerifyRequest;
import com.example.practice.dto.OtpVerifyResponse;
import com.example.practice.dto.SecurityStatusResponse;
import com.example.practice.dto.SetPasswordRequest;
import com.example.practice.exception.AuthenticationFailedException;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ConflictException;
import com.example.practice.exception.EmailDeliveryException;
import com.example.practice.exception.TooManyRequestsException;
import com.example.practice.service.EmailService;
import com.example.practice.util.OtpCryptoUtil;
import com.example.practice.util.PasswordPolicy;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;

@SpringBootTest(properties = {
        "app.oauth.success-redirect=http://localhost/success",
        "app.oauth.failure-redirect=http://localhost/failure",
        "app.cors.allowed-origins=http://localhost:5173",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "otp.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
})
class PasswordManagementIntegrationTest {

    @MockitoBean private EmailService emailService;

    @Autowired private UserService userService;
    @Autowired private UserRepo userRepo;
    @Autowired private VerificationChallengeRepo challengeRepo;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JWTService jwtService;

    private User googleUser;
    private String sessionHash;

    @BeforeEach
    void setup() {
        reset(emailService);
        doNothing().when(emailService).sendVerificationCode(any(), any(), any());

        googleUser = new User();
        googleUser.setName("Google Shopkeeper");
        googleUser.setEmail("google-" + UUID.randomUUID() + "@example.com");
        googleUser.setPassword(null);
        googleUser.setRole(User.Role.USER);
        googleUser.setAuthProvider(User.AuthProvider.GOOGLE);
        googleUser.setGoogleId("google-sub-" + UUID.randomUUID());
        googleUser.setTokenVersion(0);
        googleUser = userRepo.saveAndFlush(googleUser);

        sessionHash = OtpCryptoUtil.sha256Hex("session-token-" + UUID.randomUUID());
        authenticateAs(googleUser);
    }

    private void authenticateAs(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private String captureSentOtp(String expectedEmail) {
        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendVerificationCode(eq(expectedEmail), codeCaptor.capture(), eq(VerificationPurpose.SET_PASSWORD));
        return codeCaptor.getValue();
    }

    @Test
    void fullEmailOtpFlowCreatesPasswordInvalidatesOldJwtAndPreventsReplay() {
        SecurityStatusResponse before = userService.getSecurityStatus();
        assertFalse(before.isHasPassword());
        assertTrue(before.isGoogleConnected());

        // Cannot set password without OTP verification token
        SetPasswordRequest withoutToken = new SetPasswordRequest();
        withoutToken.setNewPassword("my secure shop passphrase!");
        withoutToken.setConfirmPassword("my secure shop passphrase!");
        withoutToken.setVerificationToken("forged-token");
        assertThrows(BadRequestException.class,
                () -> userService.setPassword(withoutToken, sessionHash, new MockHttpServletResponse()));

        String oldJwt = jwtService.generateToken(googleUser);
        assertTrue(jwtService.validateToken(oldJwt, googleUser));

        // 1. Send OTP to registered email
        OtpSendResponse sent = userService.sendSetPasswordOtp(sessionHash);
        assertTrue(sent.getMaskedEmail().startsWith("g***@"));
        assertEquals(300, sent.getExpiresIn());
        assertEquals(60, sent.getResendAfter());
        String otp = captureSentOtp(googleUser.getEmail());

        // Resend immediately blocked by 60s cooldown
        assertThrows(TooManyRequestsException.class, () -> userService.sendSetPasswordOtp(sessionHash));

        // 2. Verify OTP in another session fails
        String otherSessionHash = OtpCryptoUtil.sha256Hex("other-session");
        OtpVerifyRequest wrongSession = new OtpVerifyRequest();
        wrongSession.setChallengeId(sent.getChallengeId());
        wrongSession.setOtp(otp);
        assertThrows(BadRequestException.class, () -> userService.verifySetPasswordOtp(wrongSession, otherSessionHash));

        // 3. Verify OTP succeeds & issues single-use verification token
        OtpVerifyRequest verifyReq = new OtpVerifyRequest();
        verifyReq.setChallengeId(sent.getChallengeId());
        verifyReq.setOtp(otp);
        OtpVerifyResponse verified = userService.verifySetPasswordOtp(verifyReq, sessionHash);
        assertTrue(verified.isVerified());

        // Cannot replay the verified OTP
        assertThrows(BadRequestException.class, () -> userService.verifySetPasswordOtp(verifyReq, sessionHash));

        // 4. Create password using single-use token
        long usersBefore = userRepo.count();
        SetPasswordRequest setReq = new SetPasswordRequest();
        setReq.setNewPassword("my secure shop passphrase!");
        setReq.setConfirmPassword("my secure shop passphrase!");
        setReq.setVerificationToken(verified.getVerificationToken());

        SecurityStatusResponse after = userService.setPassword(setReq, sessionHash, new MockHttpServletResponse());
        assertTrue(after.isHasPassword());
        assertTrue(after.isGoogleConnected());

        // No duplicate user; authProvider stays GOOGLE; BCrypt hashed
        assertEquals(usersBefore, userRepo.count());
        User updated = userRepo.findById(googleUser.getId()).orElseThrow();
        assertEquals(User.AuthProvider.GOOGLE, updated.getAuthProvider());
        assertNotEquals("my secure shop passphrase!", updated.getPassword());
        assertTrue(passwordEncoder.matches("my secure shop passphrase!", updated.getPassword()));

        // Old JWT invalidated immediately
        assertFalse(jwtService.validateToken(oldJwt, updated));

        // Cannot reuse verification token or overwrite existing password
        assertThrows(ConflictException.class,
                () -> userService.setPassword(setReq, sessionHash, new MockHttpServletResponse()));

        // Email/password login now works
        LoginRequest login = new LoginRequest();
        login.setEmail(googleUser.getEmail());
        login.setPassword("my secure shop passphrase!");
        assertEquals(googleUser.getId(),
                userService.verify(login, new MockHttpServletResponse()).getUserId());
    }

    @Test
    void wrongOtpIncrementsAttemptsAndInvalidatesAfterFiveFailures() {
        OtpSendResponse sent = userService.sendSetPasswordOtp(sessionHash);
        OtpVerifyRequest wrong = new OtpVerifyRequest();
        wrong.setChallengeId(sent.getChallengeId());
        wrong.setOtp("000000");

        for (int i = 0; i < 4; i++) {
            assertThrows(BadRequestException.class, () -> userService.verifySetPasswordOtp(wrong, sessionHash));
        }
        assertThrows(TooManyRequestsException.class, () -> userService.verifySetPasswordOtp(wrong, sessionHash));

        VerificationChallenge latest = challengeRepo
                .findTopByUserAndPurposeOrderByCreatedAtDesc(googleUser, VerificationPurpose.SET_PASSWORD)
                .orElseThrow();
        assertEquals(VerificationStatus.INVALIDATED, latest.getStatus());
        assertEquals(5, latest.getAttempts());
    }

    @Test
    void expiredOtpIsRejectedAndEmailDeliveryFailureInvalidatesChallenge() {
        OtpSendResponse sent = userService.sendSetPasswordOtp(sessionHash);
        String otp = captureSentOtp(googleUser.getEmail());

        VerificationChallenge latest = challengeRepo
                .findTopByUserAndPurposeOrderByCreatedAtDesc(googleUser, VerificationPurpose.SET_PASSWORD)
                .orElseThrow();
        latest.setExpiresAt(LocalDateTime.now().minusSeconds(1));
        challengeRepo.saveAndFlush(latest);

        OtpVerifyRequest verifyReq = new OtpVerifyRequest();
        verifyReq.setChallengeId(sent.getChallengeId());
        verifyReq.setOtp(otp);
        assertThrows(BadRequestException.class, () -> userService.verifySetPasswordOtp(verifyReq, sessionHash));

        // Simulate email delivery failure
        reset(emailService);
        doThrow(new EmailDeliveryException("SMTP down"))
                .when(emailService).sendVerificationCode(any(), any(), any());

        latest.setLastSentAt(LocalDateTime.now().minusSeconds(120));
        challengeRepo.saveAndFlush(latest);

        assertThrows(EmailDeliveryException.class, () -> userService.sendSetPasswordOtp(sessionHash));
        VerificationChallenge afterFail = challengeRepo
                .findTopByUserAndPurposeOrderByCreatedAtDesc(googleUser, VerificationPurpose.SET_PASSWORD)
                .orElseThrow();
        assertEquals(VerificationStatus.INVALIDATED, afterFail.getStatus());
    }

    @Test
    void changePasswordWorksWithoutOtpAndInvalidatesOldPasswordAndJwt() {
        googleUser.setPassword(passwordEncoder.encode("initial-very-long-password!"));
        googleUser = userRepo.saveAndFlush(googleUser);
        authenticateAs(googleUser);
        String oldToken = jwtService.generateToken(googleUser);

        ChangePasswordRequest wrong = new ChangePasswordRequest();
        wrong.setCurrentPassword("wrong-current-password!");
        wrong.setNewPassword("updated-very-long-password!");
        wrong.setConfirmPassword("updated-very-long-password!");
        assertThrows(BadRequestException.class,
                () -> userService.changePassword(wrong, new MockHttpServletResponse()));

        ChangePasswordRequest valid = new ChangePasswordRequest();
        valid.setCurrentPassword("initial-very-long-password!");
        valid.setNewPassword("updated-very-long-password!");
        valid.setConfirmPassword("updated-very-long-password!");
        userService.changePassword(valid, new MockHttpServletResponse());

        User reloaded = userRepo.findById(googleUser.getId()).orElseThrow();
        assertFalse(jwtService.validateToken(oldToken, reloaded));

        LoginRequest oldLogin = new LoginRequest();
        oldLogin.setEmail(googleUser.getEmail());
        oldLogin.setPassword("initial-very-long-password!");
        assertThrows(AuthenticationFailedException.class,
                () -> userService.verify(oldLogin, new MockHttpServletResponse()));

        LoginRequest newLogin = new LoginRequest();
        newLogin.setEmail(googleUser.getEmail());
        newLogin.setPassword("updated-very-long-password!");
        assertEquals(googleUser.getId(),
                userService.verify(newLogin, new MockHttpServletResponse()).getUserId());
    }

    @Test
    void passwordPolicyValidatesRules() {
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("shortpass", "shortpass"));
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("password12345678", "password12345678"));
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("a".repeat(73), "a".repeat(73)));
        assertThrows(BadRequestException.class,
                () -> PasswordPolicy.validateNewPassword("valid long passphrase one", "different passphrase two"));
        PasswordPolicy.validateNewPassword("correct horse battery staple!", "correct horse battery staple!");
    }
}
