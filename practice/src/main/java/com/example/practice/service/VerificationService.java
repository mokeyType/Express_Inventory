package com.example.practice.service;

import com.example.practice.Entity.User;
import com.example.practice.Entity.VerificationChallenge;
import com.example.practice.Entity.VerificationPurpose;
import com.example.practice.Entity.VerificationStatus;
import com.example.practice.Repo.UserRepo;
import com.example.practice.Repo.VerificationChallengeRepo;
import com.example.practice.dto.OtpSendResponse;
import com.example.practice.dto.OtpVerifyResponse;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.ConflictException;
import com.example.practice.exception.EmailDeliveryException;
import com.example.practice.exception.ResourceNotFoundException;
import com.example.practice.exception.TooManyRequestsException;
import com.example.practice.ratelimit.RateLimitDecision;
import com.example.practice.ratelimit.RateLimitService;
import com.example.practice.util.OtpCryptoUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Reusable email OTP verification module bound to (user, sessionHash, purpose).
 * Never logs OTP codes, hashes, or verification tokens.
 */
@Service
public class VerificationService {

    private static final Logger log = LoggerFactory.getLogger(VerificationService.class);

    public static final int OTP_EXPIRY_SECONDS = 300;        // 5 minutes
    public static final int TOKEN_EXPIRY_SECONDS = 300;      // 5 minutes
    public static final int RESEND_COOLDOWN_SECONDS = 60;    // 60 seconds
    public static final int MAX_ATTEMPTS_PER_CHALLENGE = 5;
    public static final int MAX_SENDS_PER_HOUR = 5;
    public static final int MAX_TOTAL_ATTEMPTS_PER_HOUR = 15;

    private static final List<VerificationStatus> ACTIVE_STATUSES = List.of(
            VerificationStatus.PENDING,
            VerificationStatus.VERIFIED
    );
    private static final List<VerificationStatus> OBSOLETE_STATUSES = List.of(
            VerificationStatus.CONSUMED,
            VerificationStatus.EXPIRED,
            VerificationStatus.INVALIDATED
    );

    @Autowired
    private VerificationChallengeRepo challengeRepo;

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private EmailService emailService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired(required = false)
    private RateLimitService rateLimitService;

    @Value("${otp.secret:${jwt.secret}}")
    private String otpSecret;

    public OtpSendResponse sendOtp(int userId, String sessionHash, VerificationPurpose purpose) {
        if (sessionHash == null || sessionHash.isBlank()) {
            throw new BadRequestException("Active authentication session is required.");
        }

        // Global SMTP safety guard protecting shared Gmail SMTP account across all users.
        if (rateLimitService != null) {
            RateLimitDecision emailDecision = rateLimitService.tryConsumeGlobalEmail();
            if (!emailDecision.allowed()) {
                throw new TooManyRequestsException(
                        "Email verification is temporarily busy. Please try again shortly.",
                        emailDecision.retryAfterSeconds()
                );
            }
        }

        // Step 1: Reserve challenge inside a short locked write transaction.
        String otp = OtpCryptoUtil.generateSixDigitOtp();
        PreparedChallenge prepared = runInNewWriteTx(() ->
                prepareNewChallenge(userId, sessionHash, purpose, otp));

        // Step 2: Deliver email OUTSIDE the DB transaction so no row locks wait on SMTP/HTTPS.
        try {
            emailService.sendVerificationCode(prepared.recipientEmail(), otp, purpose);
        } catch (EmailDeliveryException ex) {
            runInNewWriteTx(() -> {
                challengeRepo.findById(prepared.entityId()).ifPresent(ch -> {
                    ch.setStatus(VerificationStatus.INVALIDATED);
                    ch.setOtpHash(null);
                    challengeRepo.saveAndFlush(ch);
                });
                return null;
            });
            throw ex;
        }

        log.info("Issued OTP challenge for user {} (purpose={})", userId, purpose);
        return new OtpSendResponse(
                "Verification code sent successfully",
                prepared.challengeId(),
                OtpCryptoUtil.maskEmail(prepared.recipientEmail()),
                OTP_EXPIRY_SECONDS,
                RESEND_COOLDOWN_SECONDS
        );
    }

    private PreparedChallenge prepareNewChallenge(
            int userId, String sessionHash, VerificationPurpose purpose, String otp) {
        User user = userRepo.findWithLockById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));

        if (purpose == VerificationPurpose.SET_PASSWORD && user.hasPasswordConfigured()) {
            throw new ConflictException(
                    "A password is already configured for this account. Use Update Password instead.");
        }
        if (purpose == VerificationPurpose.CHANGE_PASSWORD && !user.hasPasswordConfigured()) {
            throw new ConflictException(
                    "No password is configured for this account. Use Create Password instead.");
        }

        String recipientEmail = user.getEmail();
        if (recipientEmail == null || recipientEmail.isBlank()) {
            throw new BadRequestException("No verified email address is associated with this account.");
        }

        LocalDateTime now = LocalDateTime.now();

        // Resend cooldown (60s)
        Optional<VerificationChallenge> latestOpt =
                challengeRepo.findTopByUserAndPurposeOrderByCreatedAtDesc(user, purpose);
        if (latestOpt.isPresent()) {
            VerificationChallenge latest = latestOpt.get();
            long elapsedSeconds = Duration.between(latest.getLastSentAt(), now).getSeconds();
            if (elapsedSeconds < RESEND_COOLDOWN_SECONDS && latest.getStatus() != VerificationStatus.INVALIDATED) {
                long wait = RESEND_COOLDOWN_SECONDS - Math.max(0, elapsedSeconds);
                throw new TooManyRequestsException(
                        "Please wait " + wait + " seconds before requesting another verification code.",
                        wait
                );
            }
        }

        // Per-user hourly send cap & cumulative failed attempt cap (prevents resend bypass)
        LocalDateTime oneHourAgo = now.minusHours(1);
        long sendsLastHour = challengeRepo.countByUserAndPurposeAndCreatedAtAfter(user, purpose, oneHourAgo);
        if (sendsLastHour >= MAX_SENDS_PER_HOUR) {
            throw new TooManyRequestsException(
                    "Too many verification codes requested. Please try again later.",
                    300
            );
        }
        long attemptsLastHour = challengeRepo.sumAttemptsSince(user, purpose, oneHourAgo);
        if (attemptsLastHour >= MAX_TOTAL_ATTEMPTS_PER_HOUR) {
            throw new TooManyRequestsException(
                    "Too many verification attempts. Please try again later.",
                    300
            );
        }

        // Invalidate any prior active OTP/token challenges for this user + purpose
        List<VerificationChallenge> existingActive =
                challengeRepo.findByUserAndPurposeAndStatusIn(user, purpose, ACTIVE_STATUSES);
        for (VerificationChallenge active : existingActive) {
            active.setStatus(VerificationStatus.INVALIDATED);
            active.setOtpHash(null);
            active.setVerificationTokenHash(null);
        }
        if (!existingActive.isEmpty()) {
            challengeRepo.saveAllAndFlush(existingActive);
        }

        String challengeId = UUID.randomUUID().toString();
        String otpHash = hashOtp(challengeId, user.getId(), purpose, otp);

        VerificationChallenge challenge = new VerificationChallenge();
        challenge.setChallengeId(challengeId);
        challenge.setUser(user);
        challenge.setPurpose(purpose);
        challenge.setSessionHash(sessionHash);
        challenge.setOtpHash(otpHash);
        challenge.setStatus(VerificationStatus.PENDING);
        challenge.setAttempts(0);
        challenge.setCreatedAt(now);
        challenge.setLastSentAt(now);
        challenge.setExpiresAt(now.plusSeconds(OTP_EXPIRY_SECONDS));

        VerificationChallenge saved = challengeRepo.saveAndFlush(challenge);
        return new PreparedChallenge(saved.getId(), saved.getChallengeId(), recipientEmail);
    }

    public OtpVerifyResponse verifyOtp(
            int userId, String sessionHash, VerificationPurpose purpose, String challengeId, String otp) {
        if (challengeId == null || challengeId.isBlank() || otp == null || otp.isBlank()) {
            throw new BadRequestException("Challenge ID and 6-digit verification code are required.");
        }

        // Execute inside REQUIRES_NEW so failed attempt increments commit before throwing!
        VerifyOutcome outcome = runInNewWriteTx(() ->
                verifyOtpInTransaction(userId, sessionHash, purpose, challengeId.trim(), otp.trim()));

        if (outcome.error() != null) {
            throw outcome.error();
        }
        return outcome.response();
    }

    private VerifyOutcome verifyOtpInTransaction(
            int userId, String sessionHash, VerificationPurpose purpose, String challengeId, String otp) {
        User user = userRepo.findWithLockById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account no longer exists."));

        VerificationChallenge challenge = challengeRepo
                .findWithLockByChallengeIdAndUser(challengeId, user)
                .orElse(null);

        if (challenge == null || challenge.getPurpose() != purpose) {
            return new VerifyOutcome(null, new BadRequestException("Invalid or expired verification challenge."));
        }

        if (!OtpCryptoUtil.constantTimeEquals(challenge.getSessionHash(), sessionHash)) {
            return new VerifyOutcome(null, new BadRequestException("Verification code must be used in the same session."));
        }

        if (challenge.getStatus() != VerificationStatus.PENDING) {
            return new VerifyOutcome(null, new BadRequestException(
                    "This verification code is no longer valid. Please request a new code."));
        }

        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(challenge.getExpiresAt())) {
            challenge.setStatus(VerificationStatus.EXPIRED);
            challenge.setOtpHash(null);
            challengeRepo.saveAndFlush(challenge);
            return new VerifyOutcome(null, new BadRequestException(
                    "This verification code has expired. Please request a new code."));
        }

        if (challenge.getAttempts() >= MAX_ATTEMPTS_PER_CHALLENGE) {
            challenge.setStatus(VerificationStatus.INVALIDATED);
            challenge.setOtpHash(null);
            challengeRepo.saveAndFlush(challenge);
            return new VerifyOutcome(null, new TooManyRequestsException(
                    "Maximum verification attempts reached. Please request a new code."));
        }

        String expectedHash = challenge.getOtpHash();
        String submittedHash = hashOtp(challenge.getChallengeId(), user.getId(), purpose, otp);
        if (!OtpCryptoUtil.constantTimeEquals(expectedHash, submittedHash)) {
            int nextAttempts = challenge.getAttempts() + 1;
            challenge.setAttempts(nextAttempts);
            if (nextAttempts >= MAX_ATTEMPTS_PER_CHALLENGE) {
                challenge.setStatus(VerificationStatus.INVALIDATED);
                challenge.setOtpHash(null);
                challengeRepo.saveAndFlush(challenge);
                return new VerifyOutcome(null, new TooManyRequestsException(
                        "Maximum verification attempts reached. Please request a new code."));
            }
            challengeRepo.saveAndFlush(challenge);
            int remaining = MAX_ATTEMPTS_PER_CHALLENGE - nextAttempts;
            return new VerifyOutcome(null, new BadRequestException(
                    "Incorrect verification code. " + remaining + " attempt(s) remaining."));
        }

        // OTP matched — transition to VERIFIED and issue single-use opaque verification token.
        String rawToken = OtpCryptoUtil.generateOpaqueToken();
        challenge.setStatus(VerificationStatus.VERIFIED);
        challenge.setOtpHash(null); // Prevent OTP replay
        challenge.setVerifiedAt(now);
        challenge.setVerificationTokenHash(hashToken(rawToken, user.getId(), purpose));
        challenge.setTokenExpiresAt(now.plusSeconds(TOKEN_EXPIRY_SECONDS));
        challengeRepo.saveAndFlush(challenge);

        log.info("Verified OTP challenge for user {} (purpose={})", userId, purpose);
        return new VerifyOutcome(new OtpVerifyResponse(true, rawToken, TOKEN_EXPIRY_SECONDS), null);
    }

    /**
     * Atomically validates and consumes a single-use verification token inside the caller's transaction.
     */
    @Transactional
    public void consumeVerificationToken(
            User lockedUser, String sessionHash, VerificationPurpose purpose, String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BadRequestException("Email verification is required before creating a password.");
        }

        String tokenHash = hashToken(rawToken.trim(), lockedUser.getId(), purpose);
        VerificationChallenge challenge = challengeRepo
                .findWithLockByVerificationTokenHashAndUserAndPurpose(tokenHash, lockedUser, purpose)
                .orElseThrow(() -> new BadRequestException(
                        "Invalid or expired verification token. Please verify your email again."));

        if (!OtpCryptoUtil.constantTimeEquals(challenge.getSessionHash(), sessionHash)) {
            throw new BadRequestException(
                    "Verification token is not valid for this session. Please verify your email again.");
        }

        if (challenge.getStatus() != VerificationStatus.VERIFIED) {
            throw new BadRequestException(
                    "This verification token has already been used or invalidated. Please verify your email again.");
        }

        LocalDateTime now = LocalDateTime.now();
        if (challenge.getTokenExpiresAt() == null || now.isAfter(challenge.getTokenExpiresAt())) {
            challenge.setStatus(VerificationStatus.EXPIRED);
            challenge.setVerificationTokenHash(null);
            challengeRepo.saveAndFlush(challenge);
            throw new BadRequestException(
                    "Verification token has expired. Please verify your email again.");
        }

        challenge.setStatus(VerificationStatus.CONSUMED);
        challenge.setConsumedAt(now);
        challenge.setOtpHash(null);
        challenge.setVerificationTokenHash(null);
        challengeRepo.saveAndFlush(challenge);

        // Invalidate any other outstanding active challenges for this user + purpose.
        List<VerificationChallenge> others =
                challengeRepo.findByUserAndPurposeAndStatusIn(lockedUser, purpose, ACTIVE_STATUSES);
        for (VerificationChallenge other : others) {
            other.setStatus(VerificationStatus.INVALIDATED);
            other.setOtpHash(null);
            other.setVerificationTokenHash(null);
        }
        if (!others.isEmpty()) {
            challengeRepo.saveAllAndFlush(others);
        }
    }

    @Scheduled(fixedDelay = 30 * 60 * 1000L)
    @Transactional
    public void cleanupObsoleteChallenges() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        int deleted = challengeRepo.deleteObsoleteBefore(OBSOLETE_STATUSES, cutoff);
        if (deleted > 0) {
            log.info("Cleaned up {} obsolete verification challenge(s)", deleted);
        }
    }

    private String hashOtp(String challengeId, int userId, VerificationPurpose purpose, String otp) {
        return OtpCryptoUtil.hmacSha256Hex(
                otpSecret,
                "otp|" + challengeId + "|" + userId + "|" + purpose.name() + "|" + otp
        );
    }

    private String hashToken(String rawToken, int userId, VerificationPurpose purpose) {
        return OtpCryptoUtil.hmacSha256Hex(
                otpSecret,
                "tok|" + userId + "|" + purpose.name() + "|" + rawToken
        );
    }

    // --- Pre-account email OTP verification (REGISTER_EMAIL) ---

    private static final int EMAIL_LOCK_STRIPES = 64;
    private final Object[] emailLocks = initStripedLocks();

    private static Object[] initStripedLocks() {
        Object[] locks = new Object[EMAIL_LOCK_STRIPES];
        for (int i = 0; i < locks.length; i++) {
            locks[i] = new Object();
        }
        return locks;
    }

    private Object lockForEmail(String normalizedEmail) {
        int idx = Math.floorMod(normalizedEmail.hashCode(), EMAIL_LOCK_STRIPES);
        return emailLocks[idx];
    }

    public OtpSendResponse sendRegistrationOtp(String rawEmail, String sessionHash) {
        if (sessionHash == null || sessionHash.isBlank()) {
            throw new BadRequestException("Registration session is required.");
        }
        String normalizedEmail = normalizeEmail(rawEmail);

        if (rateLimitService != null) {
            RateLimitDecision emailDecision = rateLimitService.tryConsumeEmail(
                    normalizedEmail, com.example.practice.ratelimit.RateLimitPolicy.EMAIL_REGISTER_OTP_SEND);
            if (!emailDecision.allowed()) {
                throw new TooManyRequestsException(
                        "Too many verification codes requested for this email. Please try again later.",
                        emailDecision.retryAfterSeconds()
                );
            }
            RateLimitDecision globalDecision = rateLimitService.tryConsumeGlobalEmail();
            if (!globalDecision.allowed()) {
                throw new TooManyRequestsException(
                        "Email verification is temporarily busy. Please try again shortly.",
                        globalDecision.retryAfterSeconds()
                );
            }
        }

        String otp = OtpCryptoUtil.generateSixDigitOtp();
        PreparedChallenge prepared;
        synchronized (lockForEmail(normalizedEmail)) {
            prepared = runInNewWriteTx(() ->
                    prepareNewRegistrationChallenge(normalizedEmail, sessionHash, otp));
        }

        // Send email outside DB transaction so no row locks wait on SMTP.
        try {
            emailService.sendVerificationCode(normalizedEmail, otp, VerificationPurpose.REGISTER_EMAIL);
        } catch (EmailDeliveryException ex) {
            runInNewWriteTx(() -> {
                challengeRepo.findById(prepared.entityId()).ifPresent(ch -> {
                    ch.setStatus(VerificationStatus.INVALIDATED);
                    ch.setOtpHash(null);
                    challengeRepo.saveAndFlush(ch);
                });
                return null;
            });
            throw ex;
        }

        log.info("Issued registration OTP challenge (purpose=REGISTER_EMAIL)");
        return new OtpSendResponse(
                "If this email is eligible for registration, a verification code has been sent.",
                prepared.challengeId(),
                OtpCryptoUtil.maskEmail(normalizedEmail),
                OTP_EXPIRY_SECONDS,
                RESEND_COOLDOWN_SECONDS
        );
    }

    private PreparedChallenge prepareNewRegistrationChallenge(
            String normalizedEmail, String sessionHash, String otp) {
        LocalDateTime now = LocalDateTime.now();

        Optional<VerificationChallenge> latestOpt = challengeRepo
                .findTopByTargetEmailAndPurposeOrderByCreatedAtDesc(
                        normalizedEmail, VerificationPurpose.REGISTER_EMAIL);
        if (latestOpt.isPresent()) {
            VerificationChallenge latest = latestOpt.get();
            long elapsedSeconds = Duration.between(latest.getLastSentAt(), now).getSeconds();
            if (elapsedSeconds < RESEND_COOLDOWN_SECONDS && latest.getStatus() != VerificationStatus.INVALIDATED) {
                long wait = RESEND_COOLDOWN_SECONDS - Math.max(0, elapsedSeconds);
                throw new TooManyRequestsException(
                        "Please wait " + wait + " seconds before requesting another verification code.",
                        wait
                );
            }
        }

        LocalDateTime oneHourAgo = now.minusHours(1);
        long sendsLastHour = challengeRepo.countByTargetEmailAndPurposeAndCreatedAtAfter(
                normalizedEmail, VerificationPurpose.REGISTER_EMAIL, oneHourAgo);
        if (sendsLastHour >= MAX_SENDS_PER_HOUR) {
            throw new TooManyRequestsException(
                    "Too many verification codes requested. Please try again later.",
                    300
            );
        }
        long attemptsLastHour = challengeRepo.sumAttemptsByEmailSince(
                normalizedEmail, VerificationPurpose.REGISTER_EMAIL, oneHourAgo);
        if (attemptsLastHour >= MAX_TOTAL_ATTEMPTS_PER_HOUR) {
            throw new TooManyRequestsException(
                    "Too many verification attempts. Please try again later.",
                    300
            );
        }

        List<VerificationChallenge> existingActive = challengeRepo
                .findWithLockByTargetEmailAndPurposeAndStatusIn(
                        normalizedEmail, VerificationPurpose.REGISTER_EMAIL, ACTIVE_STATUSES);
        for (VerificationChallenge active : existingActive) {
            active.setStatus(VerificationStatus.INVALIDATED);
            active.setOtpHash(null);
            active.setVerificationTokenHash(null);
        }
        if (!existingActive.isEmpty()) {
            challengeRepo.saveAllAndFlush(existingActive);
        }

        String challengeId = UUID.randomUUID().toString();
        String otpHash = hashEmailOtp(challengeId, normalizedEmail, otp);

        VerificationChallenge challenge = new VerificationChallenge();
        challenge.setChallengeId(challengeId);
        challenge.setUser(null);
        challenge.setTargetEmail(normalizedEmail);
        challenge.setPurpose(VerificationPurpose.REGISTER_EMAIL);
        challenge.setSessionHash(sessionHash);
        challenge.setOtpHash(otpHash);
        challenge.setStatus(VerificationStatus.PENDING);
        challenge.setAttempts(0);
        challenge.setCreatedAt(now);
        challenge.setLastSentAt(now);
        challenge.setExpiresAt(now.plusSeconds(OTP_EXPIRY_SECONDS));

        VerificationChallenge saved = challengeRepo.saveAndFlush(challenge);
        return new PreparedChallenge(saved.getId(), saved.getChallengeId(), normalizedEmail);
    }

    public OtpVerifyResponse verifyRegistrationOtp(
            String rawEmail, String sessionHash, String challengeId, String otp) {
        if (sessionHash == null || sessionHash.isBlank()) {
            throw new BadRequestException("Invalid or expired verification session. Please request a new code.");
        }
        if (challengeId == null || challengeId.isBlank() || otp == null || otp.isBlank()) {
            throw new BadRequestException("Challenge ID and 6-digit verification code are required.");
        }
        String normalizedEmail = normalizeEmail(rawEmail);

        // Execute inside REQUIRES_NEW so failed attempt increments commit before throwing!
        VerifyOutcome outcome = runInNewWriteTx(() ->
                verifyRegistrationOtpInTx(normalizedEmail, sessionHash, challengeId.trim(), otp.trim()));
        if (outcome.error() != null) {
            throw outcome.error();
        }
        return outcome.response();
    }

    private VerifyOutcome verifyRegistrationOtpInTx(
            String normalizedEmail, String sessionHash, String challengeId, String otp) {
        VerificationChallenge challenge = challengeRepo
                .findWithLockByChallengeIdAndTargetEmailAndPurpose(
                        challengeId, normalizedEmail, VerificationPurpose.REGISTER_EMAIL)
                .orElse(null);

        if (challenge == null) {
            return new VerifyOutcome(null, new BadRequestException("Invalid or expired verification code."));
        }
        if (!OtpCryptoUtil.constantTimeEquals(challenge.getSessionHash(), sessionHash)) {
            return new VerifyOutcome(null, new BadRequestException("Verification code must be used in the same session."));
        }
        if (challenge.getStatus() != VerificationStatus.PENDING) {
            return new VerifyOutcome(null, new BadRequestException(
                    "This verification code is no longer valid. Please request a new code."));
        }

        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(challenge.getExpiresAt())) {
            challenge.setStatus(VerificationStatus.EXPIRED);
            challenge.setOtpHash(null);
            challengeRepo.saveAndFlush(challenge);
            return new VerifyOutcome(null, new BadRequestException(
                    "This verification code has expired. Please request a new code."));
        }

        if (challenge.getAttempts() >= MAX_ATTEMPTS_PER_CHALLENGE) {
            challenge.setStatus(VerificationStatus.INVALIDATED);
            challenge.setOtpHash(null);
            challengeRepo.saveAndFlush(challenge);
            return new VerifyOutcome(null, new TooManyRequestsException(
                    "Maximum verification attempts reached. Please request a new code.",
                    60
            ));
        }

        String expectedHash = challenge.getOtpHash();
        String submittedHash = hashEmailOtp(challenge.getChallengeId(), normalizedEmail, otp);
        if (!OtpCryptoUtil.constantTimeEquals(expectedHash, submittedHash)) {
            int nextAttempts = challenge.getAttempts() + 1;
            challenge.setAttempts(nextAttempts);
            if (nextAttempts >= MAX_ATTEMPTS_PER_CHALLENGE) {
                challenge.setStatus(VerificationStatus.INVALIDATED);
                challenge.setOtpHash(null);
                challengeRepo.saveAndFlush(challenge);
                return new VerifyOutcome(null, new TooManyRequestsException(
                        "Maximum verification attempts reached. Please request a new code.",
                        60
                ));
            }
            challengeRepo.saveAndFlush(challenge);
            int remaining = MAX_ATTEMPTS_PER_CHALLENGE - nextAttempts;
            return new VerifyOutcome(null, new BadRequestException(
                    "Incorrect verification code. " + remaining + " attempt(s) remaining."));
        }

        String rawToken = OtpCryptoUtil.generateOpaqueToken();
        challenge.setStatus(VerificationStatus.VERIFIED);
        challenge.setOtpHash(null);
        challenge.setVerifiedAt(now);
        challenge.setVerificationTokenHash(hashEmailToken(rawToken, normalizedEmail));
        challenge.setTokenExpiresAt(now.plusSeconds(TOKEN_EXPIRY_SECONDS));
        challengeRepo.saveAndFlush(challenge);

        log.info("Verified registration OTP challenge (purpose=REGISTER_EMAIL)");
        return new VerifyOutcome(new OtpVerifyResponse(true, rawToken, TOKEN_EXPIRY_SECONDS), null);
    }

    @Transactional
    public void consumeRegistrationToken(String rawEmail, String sessionHash, String rawToken) {
        if (sessionHash == null || sessionHash.isBlank()) {
            throw new BadRequestException("Registration session is invalid or expired. Please verify your email again.");
        }
        if (rawToken == null || rawToken.isBlank()) {
            throw new BadRequestException("Email verification is required before creating an account.");
        }

        String normalizedEmail = normalizeEmail(rawEmail);
        String tokenHash = hashEmailToken(rawToken.trim(), normalizedEmail);

        VerificationChallenge challenge = challengeRepo
                .findWithLockByVerificationTokenHashAndTargetEmailAndPurpose(
                        tokenHash, normalizedEmail, VerificationPurpose.REGISTER_EMAIL)
                .orElseThrow(() -> new BadRequestException(
                        "Invalid or expired verification token. Please verify your email again."));

        if (!OtpCryptoUtil.constantTimeEquals(challenge.getSessionHash(), sessionHash)) {
            throw new BadRequestException(
                    "Verification token is not valid for this session. Please verify your email again.");
        }
        if (challenge.getStatus() != VerificationStatus.VERIFIED) {
            throw new BadRequestException(
                    "This verification token has already been used or invalidated. Please verify your email again.");
        }

        LocalDateTime now = LocalDateTime.now();
        if (challenge.getTokenExpiresAt() == null || now.isAfter(challenge.getTokenExpiresAt())) {
            challenge.setStatus(VerificationStatus.EXPIRED);
            challenge.setVerificationTokenHash(null);
            challengeRepo.saveAndFlush(challenge);
            throw new BadRequestException(
                    "Verification token has expired. Please verify your email again.");
        }

        challenge.setStatus(VerificationStatus.CONSUMED);
        challenge.setConsumedAt(now);
        challenge.setOtpHash(null);
        challenge.setVerificationTokenHash(null);
        challengeRepo.saveAndFlush(challenge);

        List<VerificationChallenge> others = challengeRepo
                .findWithLockByTargetEmailAndPurposeAndStatusIn(
                        normalizedEmail, VerificationPurpose.REGISTER_EMAIL, ACTIVE_STATUSES);
        for (VerificationChallenge other : others) {
            other.setStatus(VerificationStatus.INVALIDATED);
            other.setOtpHash(null);
            other.setVerificationTokenHash(null);
        }
        if (!others.isEmpty()) {
            challengeRepo.saveAllAndFlush(others);
        }
    }

    private String hashEmailOtp(String challengeId, String normalizedEmail, String otp) {
        return OtpCryptoUtil.hmacSha256Hex(
                otpSecret,
                "reg-otp|" + challengeId + "|" + normalizedEmail + "|" + otp
        );
    }

    private String hashEmailToken(String rawToken, String normalizedEmail) {
        return OtpCryptoUtil.hmacSha256Hex(
                otpSecret,
                "reg-tok|" + normalizedEmail + "|" + rawToken
        );
    }

    private static String normalizeEmail(String rawEmail) {
        return rawEmail == null ? "" : rawEmail.trim().toLowerCase();
    }

    private <T> T runInNewWriteTx(java.util.function.Supplier<T> supplier) {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        tx.setTimeout(15);
        return tx.execute(status -> supplier.get());
    }

    private record PreparedChallenge(Long entityId, String challengeId, String recipientEmail) {}
    private record VerifyOutcome(OtpVerifyResponse response, RuntimeException error) {}
}
