package com.example.practice.security;

import com.example.practice.Entity.User;
import com.example.practice.Entity.VerificationChallenge;
import com.example.practice.Entity.VerificationPurpose;
import com.example.practice.Entity.VerificationStatus;
import com.example.practice.Repo.UserRepo;
import com.example.practice.Repo.VerificationChallengeRepo;
import com.example.practice.dto.LoginResponse;
import com.example.practice.dto.OtpSendResponse;
import com.example.practice.dto.OtpVerifyResponse;
import com.example.practice.dto.RegisterOtpSendRequest;
import com.example.practice.dto.RegisterOtpVerifyRequest;
import com.example.practice.dto.RegisterRequest;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.TooManyRequestsException;
import com.example.practice.service.EmailService;
import com.example.practice.util.OtpCryptoUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;

@SpringBootTest(properties = {
        "app.oauth.success-redirect=http://localhost/success",
        "app.oauth.failure-redirect=http://localhost/failure",
        "app.cors.allowed-origins=http://localhost:5173",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "otp.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "rate-limit.email.enabled=false"
})
class RegistrationOtpIntegrationTest {

    @MockitoBean private EmailService emailService;

    @Autowired private UserService userService;
    @Autowired private UserRepo userRepo;
    @Autowired private VerificationChallengeRepo challengeRepo;

    private String sessionHash;

    @BeforeEach
    void setup() {
        reset(emailService);
        doNothing().when(emailService).sendVerificationCode(any(), any(), any());
        doNothing().when(emailService).sendWelcomeEmail(any(), any());
        sessionHash = OtpCryptoUtil.sha256Hex("reg-session-" + UUID.randomUUID());
    }

    private String captureOtp(String email) {
        ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendVerificationCode(eq(email), captor.capture(), eq(VerificationPurpose.REGISTER_EMAIL));
        return captor.getValue();
    }

    @Test
    void fullRegistrationOtpFlowPreventsBypassReplayAndWrongSession() {
        String email = "newuser-" + UUID.randomUUID() + "@example.com";

        // Cannot register directly without OTP token
        RegisterRequest bypass = new RegisterRequest();
        bypass.setName("New Shopkeeper");
        bypass.setEmail(email);
        bypass.setPassword("securepass1");
        bypass.setVerificationToken("forged-token");
        org.junit.jupiter.api.Assertions.assertThrows(BadRequestException.class,
                () -> userService.register(bypass, sessionHash, new MockHttpServletResponse()));
        assertTrue(userRepo.findByEmail(email).isEmpty());

        // Step 1: Send OTP (no user row created yet!)
        RegisterOtpSendRequest sendReq = new RegisterOtpSendRequest();
        sendReq.setName("New Shopkeeper");
        sendReq.setEmail(email);
        OtpSendResponse sent = userService.sendRegistrationOtp(sendReq, sessionHash);
        assertTrue(userRepo.findByEmail(email).isEmpty());
        String otp = captureOtp(email);

        // Resend cooldown (60s)
        org.junit.jupiter.api.Assertions.assertThrows(TooManyRequestsException.class,
                () -> userService.sendRegistrationOtp(sendReq, sessionHash));

        // Wrong session cannot verify
        String otherSession = OtpCryptoUtil.sha256Hex("other-reg-session");
        RegisterOtpVerifyRequest wrongSession = new RegisterOtpVerifyRequest();
        wrongSession.setEmail(email);
        wrongSession.setChallengeId(sent.getChallengeId());
        wrongSession.setOtp(otp);
        org.junit.jupiter.api.Assertions.assertThrows(BadRequestException.class,
                () -> userService.verifyRegistrationOtp(wrongSession, otherSession));

        // Step 2: Verify OTP
        OtpVerifyResponse verified = userService.verifyRegistrationOtp(wrongSession, sessionHash);
        assertTrue(verified.isVerified());

        // Cannot replay OTP
        org.junit.jupiter.api.Assertions.assertThrows(BadRequestException.class,
                () -> userService.verifyRegistrationOtp(wrongSession, sessionHash));

        // Step 3: Complete registration
        RegisterRequest regReq = new RegisterRequest();
        regReq.setName("New Shopkeeper");
        regReq.setEmail(email);
        regReq.setPassword("securepass1");
        regReq.setVerificationToken(verified.getVerificationToken());

        LoginResponse created = userService.register(regReq, sessionHash, new MockHttpServletResponse());
        assertEquals(email, created.getEmail());
        assertTrue(userRepo.findByEmail(email).isPresent());
        assertTrue(created.isShowDemoOnLogin());

        // Cannot reuse verification token
        org.junit.jupiter.api.Assertions.assertThrows(BadRequestException.class,
                () -> userService.register(regReq, sessionHash, new MockHttpServletResponse()));
    }

    @Test
    void duplicateEmailThrowsConflictWithoutSendingEmail() {
        String existingEmail = "existing-" + UUID.randomUUID() + "@example.com";
        User existing = new User();
        existing.setName("Existing");
        existing.setEmail(existingEmail);
        existing.setRole(User.Role.USER);
        existing.setAuthProvider(User.AuthProvider.LOCAL);
        existing.setPassword("hashed");
        userRepo.saveAndFlush(existing);

        RegisterOtpSendRequest sendReq = new RegisterOtpSendRequest();
        sendReq.setName("Someone Else");
        sendReq.setEmail(existingEmail);

        com.example.practice.exception.ConflictException ex =
                org.junit.jupiter.api.Assertions.assertThrows(
                        com.example.practice.exception.ConflictException.class,
                        () -> userService.sendRegistrationOtp(sendReq, sessionHash)
                );
        assertEquals("Email already registered", ex.getMessage());
        verify(emailService, never()).sendVerificationCode(any(), any(), any());

        // Google-only account returns a helpful provider message instead of sending an OTP
        String googleEmail = "google-" + UUID.randomUUID() + "@example.com";
        User googleUser = new User();
        googleUser.setName("Google User");
        googleUser.setEmail(googleEmail);
        googleUser.setRole(User.Role.USER);
        googleUser.setAuthProvider(User.AuthProvider.GOOGLE);
        googleUser.setPassword(null);
        userRepo.saveAndFlush(googleUser);

        sendReq.setEmail(googleEmail);
        com.example.practice.exception.WrongAuthProviderException googleEx =
                org.junit.jupiter.api.Assertions.assertThrows(
                        com.example.practice.exception.WrongAuthProviderException.class,
                        () -> userService.sendRegistrationOtp(sendReq, sessionHash)
                );
        assertTrue(googleEx.getMessage().contains("Google"));
        verify(emailService, never()).sendVerificationCode(any(), any(), any());
    }

    @Test
    void wrongAttemptsInvalidateChallengeAndExpiredOtpIsRejected() {
        String email = "attempts-" + UUID.randomUUID() + "@example.com";
        RegisterOtpSendRequest sendReq = new RegisterOtpSendRequest();
        sendReq.setName("Shopkeeper");
        sendReq.setEmail(email);
        OtpSendResponse sent = userService.sendRegistrationOtp(sendReq, sessionHash);

        RegisterOtpVerifyRequest wrong = new RegisterOtpVerifyRequest();
        wrong.setEmail(email);
        wrong.setChallengeId(sent.getChallengeId());
        wrong.setOtp("000000");

        for (int i = 0; i < 4; i++) {
            org.junit.jupiter.api.Assertions.assertThrows(BadRequestException.class,
                    () -> userService.verifyRegistrationOtp(wrong, sessionHash));
        }
        org.junit.jupiter.api.Assertions.assertThrows(TooManyRequestsException.class,
                () -> userService.verifyRegistrationOtp(wrong, sessionHash));

        VerificationChallenge ch = challengeRepo
                .findTopByTargetEmailAndPurposeOrderByCreatedAtDesc(email, VerificationPurpose.REGISTER_EMAIL)
                .orElseThrow();
        assertEquals(VerificationStatus.INVALIDATED, ch.getStatus());
        assertEquals(5, ch.getAttempts());

        // Expiry check
        String email2 = "expired-" + UUID.randomUUID() + "@example.com";
        sendReq.setEmail(email2);
        OtpSendResponse sent2 = userService.sendRegistrationOtp(sendReq, sessionHash);
        String otp2 = captureOtp(email2);

        VerificationChallenge ch2 = challengeRepo
                .findTopByTargetEmailAndPurposeOrderByCreatedAtDesc(email2, VerificationPurpose.REGISTER_EMAIL)
                .orElseThrow();
        ch2.setExpiresAt(LocalDateTime.now().minusSeconds(1));
        challengeRepo.saveAndFlush(ch2);

        RegisterOtpVerifyRequest verifyExpired = new RegisterOtpVerifyRequest();
        verifyExpired.setEmail(email2);
        verifyExpired.setChallengeId(sent2.getChallengeId());
        verifyExpired.setOtp(otp2);
        org.junit.jupiter.api.Assertions.assertThrows(BadRequestException.class,
                () -> userService.verifyRegistrationOtp(verifyExpired, sessionHash));
    }
}
