package com.example.practice.security;

import com.example.practice.Entity.User;
import com.example.practice.Entity.User.AuthProvider;
import com.example.practice.Repo.UserRepo;
import com.example.practice.dto.ChangePasswordRequest;
import com.example.practice.dto.LoginRequest;
import com.example.practice.dto.LoginResponse;
import com.example.practice.dto.RegisterRequest;
import com.example.practice.dto.SecurityStatusResponse;
import com.example.practice.dto.SetPasswordRequest;
import com.example.practice.exception.AuthenticationFailedException;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ConflictException;
import com.example.practice.exception.ResourceNotFoundException;
import com.example.practice.exception.WrongAuthProviderException;
import com.example.practice.service.EmailService;
import com.example.practice.util.PasswordPolicy;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);
    static final int RECENT_GOOGLE_AUTH_MINUTES = 15;

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private JWTService jwtService;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtCookieService jwtCookieService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private AuthUtil authUtil;

    public LoginResponse register(RegisterRequest request, HttpServletResponse response) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        log.info("Register attempt: {}", normalizedEmail);

        userRepo.findByEmail(normalizedEmail).ifPresent(this::throwExistingEmailException);

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setRole(User.Role.USER);
        user.setTokenVersion(0);

        User saved;
        try {
            saved = userRepo.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            userRepo.findByEmail(normalizedEmail).ifPresent(this::throwExistingEmailException);
            throw new ConflictException("Email already registered");
        }
        log.info("LOCAL user registered: {}", normalizedEmail);

        String token = jwtService.generateToken(saved);
        jwtCookieService.addJwtCookie(response, token);
        try {
            emailService.sendWelcomeEmail(saved.getEmail(), saved.getName());
        } catch (Exception e) {
            log.warn("Failed to send welcome email to {}", saved.getEmail(), e);
        }
        return new LoginResponse(
                saved.getName(),
                saved.getEmail(),
                saved.getId(),
                saved.getAuthProvider().name()
        );
    }

    public LoginResponse verify(LoginRequest request, HttpServletResponse response) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        log.info("Login attempt: {}", normalizedEmail);

        User user = userRepo.findByEmail(normalizedEmail)
                .orElseThrow(() -> new AuthenticationFailedException("Invalid email or password"));

        // Allow Google-registered users to log in with email/password once they have set a password.
        // Return the same generic 401 message when no password exists to avoid account enumeration.
        if (!user.hasPasswordConfigured()) {
            throw new AuthenticationFailedException("Invalid email or password");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            normalizedEmail,
                            request.getPassword()
                    )
            );
        } catch (AuthenticationException ex) {
            throw new AuthenticationFailedException("Invalid email or password");
        }

        String token = jwtService.generateToken(user);
        jwtCookieService.addJwtCookie(response, token);

        log.info("Email/password login successful for user {}", user.getId());

        return new LoginResponse(
                user.getName(),
                user.getEmail(),
                user.getId(),
                user.getAuthProvider().name()
        );
    }

    @Transactional(readOnly = true)
    public SecurityStatusResponse getSecurityStatus() {
        User current = authUtil.getCurrentUser();
        User fresh = userRepo.findById(current.getId())
                .orElseThrow(() -> new AuthenticationFailedException("Authentication required"));

        return new SecurityStatusResponse(
                fresh.hasPasswordConfigured(),
                fresh.hasGoogleLinked(),
                isRecentGoogleAuth(fresh)
        );
    }

    @Transactional(timeout = 15)
    public SecurityStatusResponse setPassword(SetPasswordRequest request, HttpServletResponse response) {
        User current = authUtil.getCurrentUser();
        User user = userRepo.findWithLockById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));

        if (user.hasPasswordConfigured()) {
            throw new ConflictException(
                    "A password is already configured for this account. Use Update Password instead.");
        }

        if (!isRecentGoogleAuth(user)) {
            throw new AccessDeniedException(
                    "Please sign in with Google again before creating a password.");
        }

        PasswordPolicy.validateNewPassword(request.getNewPassword(), request.getConfirmPassword());

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        User saved = userRepo.saveAndFlush(user);

        // Rotate JWT cookie for this verified session; all older JWTs fail tv check immediately.
        jwtCookieService.addJwtCookie(response, jwtService.generateToken(saved));
        log.info("Password created for user {} (tokenVersion={})", saved.getId(), saved.getTokenVersion());

        return new SecurityStatusResponse(true, saved.hasGoogleLinked(), isRecentGoogleAuth(saved));
    }

    @Transactional(timeout = 15)
    public SecurityStatusResponse changePassword(ChangePasswordRequest request, HttpServletResponse response) {
        User current = authUtil.getCurrentUser();
        User user = userRepo.findWithLockById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));

        if (!user.hasPasswordConfigured()) {
            throw new ConflictException(
                    "No password is configured for this account. Use Create Password instead.");
        }

        // Return 400 (not 401) so frontend does not mistake a typo for an expired session.
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect.");
        }

        PasswordPolicy.validateNewPassword(request.getNewPassword(), request.getConfirmPassword());

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new BadRequestException("New password must be different from your current password.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        User saved = userRepo.saveAndFlush(user);

        // Rotate JWT cookie for this verified session; all older JWTs fail tv check immediately.
        jwtCookieService.addJwtCookie(response, jwtService.generateToken(saved));
        log.info("Password updated for user {} (tokenVersion={})", saved.getId(), saved.getTokenVersion());

        return new SecurityStatusResponse(true, saved.hasGoogleLinked(), isRecentGoogleAuth(saved));
    }

    public void logout(HttpServletResponse response) {
        jwtCookieService.clearJwtCookie(response);
    }

    private boolean isRecentGoogleAuth(User user) {
        return user.getLastGoogleAuthAt() != null
                && user.getLastGoogleAuthAt().isAfter(LocalDateTime.now().minusMinutes(RECENT_GOOGLE_AUTH_MINUTES));
    }

    private void throwExistingEmailException(User existing) {
        if (existing.getAuthProvider() == AuthProvider.GOOGLE && !existing.hasPasswordConfigured()) {
            throw new WrongAuthProviderException(
                    "This email is already registered via Google. Please log in using Google.");
        }
        throw new ConflictException("Email already registered");
    }
}
