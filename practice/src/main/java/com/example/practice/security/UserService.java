package com.example.practice.security;

import com.example.practice.Entity.User;
import com.example.practice.Entity.User.AuthProvider;
import com.example.practice.Entity.VerificationPurpose;
import com.example.practice.Repo.UserRepo;
import com.example.practice.dto.ChangePasswordRequest;
import com.example.practice.dto.DemoPreferenceRequest;
import com.example.practice.dto.DemoPreferenceResponse;
import com.example.practice.dto.LoginRequest;
import com.example.practice.dto.LoginResponse;
import com.example.practice.dto.OtpSendResponse;
import com.example.practice.dto.OtpVerifyRequest;
import com.example.practice.dto.OtpVerifyResponse;
import com.example.practice.dto.RegisterOtpSendRequest;
import com.example.practice.dto.RegisterOtpVerifyRequest;
import com.example.practice.dto.RegisterRequest;
import com.example.practice.dto.SecurityStatusResponse;
import com.example.practice.dto.SetPasswordRequest;
import com.example.practice.exception.AuthenticationFailedException;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ConflictException;
import com.example.practice.exception.ResourceNotFoundException;
import com.example.practice.exception.WrongAuthProviderException;
import com.example.practice.ratelimit.LoginAttemptThrottleService;
import com.example.practice.ratelimit.RateLimitDecision;
import com.example.practice.ratelimit.RateLimitService;
import com.example.practice.service.EmailService;
import com.example.practice.service.VerificationService;
import com.example.practice.util.PasswordPolicy;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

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
    private VerificationService verificationService;

    @Autowired(required = false)
    private LoginAttemptThrottleService loginAttemptThrottleService;

    @Autowired(required = false)
    private RateLimitService rateLimitService;

    @Autowired(required = false)
    private RegistrationSessionCookieService registrationSessionCookieService;

    @Autowired
    private AuthUtil authUtil;

    public OtpSendResponse sendRegistrationOtp(
            RegisterOtpSendRequest request,
            String sessionHash
    ) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // Anti-enumeration: if the email is already registered, return the exact same
        // generic 200 OK response WITHOUT sending an email or revealing account existence.
        if (userRepo.findByEmail(normalizedEmail).isPresent()) {
            if (rateLimitService != null) {
                rateLimitService.tryConsumeEmail(
                        normalizedEmail,
                        com.example.practice.ratelimit.RateLimitPolicy.EMAIL_REGISTER_OTP_SEND
                );
            }
            log.info("Suppressed registration OTP for already-registered email (anti-enumeration)");
            return new OtpSendResponse(
                    "If this email is eligible for registration, a verification code has been sent.",
                    java.util.UUID.randomUUID().toString(),
                    com.example.practice.util.OtpCryptoUtil.maskEmail(normalizedEmail),
                    VerificationService.OTP_EXPIRY_SECONDS,
                    VerificationService.RESEND_COOLDOWN_SECONDS
            );
        }

        return verificationService.sendRegistrationOtp(normalizedEmail, sessionHash);
    }

    public OtpVerifyResponse verifyRegistrationOtp(
            RegisterOtpVerifyRequest request,
            String sessionHash
    ) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        return verificationService.verifyRegistrationOtp(
                normalizedEmail,
                sessionHash,
                request.getChallengeId(),
                request.getOtp()
        );
    }

    @Transactional(timeout = 15)
    public LoginResponse register(
            RegisterRequest request,
            String registrationSessionHash,
            HttpServletResponse response
    ) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        log.info("Register attempt received");

        // Validate & atomically consume the single-use, session-bound, email-bound verification token
        if (verificationService != null) {
            verificationService.consumeRegistrationToken(
                    normalizedEmail,
                    registrationSessionHash,
                    request.getVerificationToken()
            );
        }

        userRepo.findByEmail(normalizedEmail).ifPresent(this::throwExistingEmailException);

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setRole(User.Role.USER);
        user.setTokenVersion(0);
        user.setShowDemoOnLogin(true);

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
        if (registrationSessionCookieService != null) {
            registrationSessionCookieService.clearCookie(response);
        }
        try {
            if (rateLimitService == null || rateLimitService.tryConsumeGlobalEmail().allowed()) {
                emailService.sendWelcomeEmail(saved.getEmail(), saved.getName());
            } else {
                log.warn("Skipped welcome email due to global SMTP safety limit");
            }
        } catch (Exception e) {
            log.warn("Failed to send welcome email to {}", saved.getEmail(), e);
        }
        return new LoginResponse(
                saved.getName(),
                saved.getEmail(),
                saved.getId(),
                saved.getAuthProvider().name(),
                saved.isShowDemoOnLogin()
        );
    }

    public LoginResponse verify(LoginRequest request, HttpServletResponse response) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        log.info("Login attempt received");

        // Enforce account-based failed-login throttling before any DB/BCrypt lookup
        if (loginAttemptThrottleService != null) {
            loginAttemptThrottleService.checkAllowed(normalizedEmail);
        }

        User user = userRepo.findByEmail(normalizedEmail).orElse(null);
        if (user == null || !user.hasPasswordConfigured()) {
            if (loginAttemptThrottleService != null) {
                loginAttemptThrottleService.recordFailure(normalizedEmail);
            }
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
            if (loginAttemptThrottleService != null) {
                loginAttemptThrottleService.recordFailure(normalizedEmail);
            }
            throw new AuthenticationFailedException("Invalid email or password");
        }

        if (loginAttemptThrottleService != null) {
            loginAttemptThrottleService.resetOnSuccess(normalizedEmail);
        }

        String token = jwtService.generateToken(user);
        jwtCookieService.addJwtCookie(response, token);

        log.info("Email/password login successful for user {}", user.getId());

        return new LoginResponse(
                user.getName(),
                user.getEmail(),
                user.getId(),
                user.getAuthProvider().name(),
                user.isShowDemoOnLogin()
        );
    }

    @Transactional(readOnly = true)
    public SecurityStatusResponse getSecurityStatus() {
        User current = authUtil.getCurrentUser();
        User fresh = userRepo.findById(current.getId())
                .orElseThrow(() -> new AuthenticationFailedException("Authentication required"));

        return new SecurityStatusResponse(
                fresh.hasPasswordConfigured(),
                fresh.hasGoogleLinked()
        );
    }

    public OtpSendResponse sendPasswordOtp(String sessionHash) {
        User current = authUtil.getCurrentUser();
        User fresh = userRepo.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));
        VerificationPurpose purpose = resolvePasswordVerificationPurpose(fresh);
        return verificationService.sendOtp(fresh.getId(), sessionHash, purpose);
    }

    public OtpVerifyResponse verifyPasswordOtp(OtpVerifyRequest request, String sessionHash) {
        User current = authUtil.getCurrentUser();
        User fresh = userRepo.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));
        VerificationPurpose purpose = resolvePasswordVerificationPurpose(fresh);
        return verificationService.verifyOtp(
                fresh.getId(),
                sessionHash,
                purpose,
                request.getChallengeId(),
                request.getOtp()
        );
    }

    private VerificationPurpose resolvePasswordVerificationPurpose(User user) {
        return user.hasPasswordConfigured()
                ? VerificationPurpose.CHANGE_PASSWORD
                : VerificationPurpose.SET_PASSWORD;
    }

    @Transactional(timeout = 15)
    public SecurityStatusResponse setPassword(
            SetPasswordRequest request,
            String sessionHash,
            HttpServletResponse response
    ) {
        User current = authUtil.getCurrentUser();
        User user = userRepo.findWithLockById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));

        if (user.hasPasswordConfigured()) {
            throw new ConflictException(
                    "A password is already configured for this account. Use Update Password instead.");
        }

        // Validate password rules BEFORE consuming the single-use verification token
        // so simple typos don't burn the user's verified OTP token unnecessarily.
        PasswordPolicy.validateNewPassword(request.getNewPassword(), request.getConfirmPassword());

        // Atomically validate and consume verification token inside this same DB transaction.
        verificationService.consumeVerificationToken(
                user,
                sessionHash,
                VerificationPurpose.SET_PASSWORD,
                request.getVerificationToken()
        );

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        User saved = userRepo.saveAndFlush(user);

        // Rotate JWT cookie for this verified session; all older JWTs fail tv check immediately.
        jwtCookieService.addJwtCookie(response, jwtService.generateToken(saved));
        log.info("Password created via Email OTP for user {} (tokenVersion={})",
                saved.getId(), saved.getTokenVersion());

        return new SecurityStatusResponse(true, saved.hasGoogleLinked());
    }

    @Transactional(timeout = 15)
    public SecurityStatusResponse changePassword(
            ChangePasswordRequest request,
            String sessionHash,
            HttpServletResponse response
    ) {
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

        // Consume single-use verification token only after all validations pass
        // so typos in current/new password don't burn the user's verified OTP token.
        verificationService.consumeVerificationToken(
                user,
                sessionHash,
                VerificationPurpose.CHANGE_PASSWORD,
                request.getVerificationToken()
        );

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        User saved = userRepo.saveAndFlush(user);

        jwtCookieService.addJwtCookie(response, jwtService.generateToken(saved));
        log.info("Password updated via Email OTP for user {} (tokenVersion={})",
                saved.getId(), saved.getTokenVersion());

        return new SecurityStatusResponse(true, saved.hasGoogleLinked());
    }

    @Transactional(timeout = 15)
    public DemoPreferenceResponse updateDemoPreference(DemoPreferenceRequest request) {
        User current = authUtil.getCurrentUser();
        User user = userRepo.findWithLockById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));
        user.setShowDemoOnLogin(request.getShowDemoOnLogin());
        User saved = userRepo.saveAndFlush(user);
        log.info("Updated demo preference for user {} to {}", saved.getId(), saved.isShowDemoOnLogin());
        return new DemoPreferenceResponse(saved.isShowDemoOnLogin());
    }

    public void logout(HttpServletResponse response) {
        jwtCookieService.clearJwtCookie(response);
    }

    private void throwExistingEmailException(User existing) {
        if (existing.getAuthProvider() == AuthProvider.GOOGLE && !existing.hasPasswordConfigured()) {
            throw new WrongAuthProviderException(
                    "This email is already registered via Google. Please log in using Google.");
        }
        throw new ConflictException("Email already registered");
    }
}
