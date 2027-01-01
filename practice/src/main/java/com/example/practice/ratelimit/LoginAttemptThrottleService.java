package com.example.practice.ratelimit;

import com.example.practice.exception.TooManyRequestsException;
import com.example.practice.util.OtpCryptoUtil;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.github.benmanes.caffeine.cache.Ticker;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.LongAdder;

/**
 * Bounded in-memory account-based failed login throttler.
 *
 * <p>Stores only SHA-256 hashes of normalized email addresses (never raw emails or passwords).
 * Uses atomic per-key {@code compute} operations so concurrent requests cannot bypass
 * {@code maxFailedAttempts}. Resets automatically on restart or cache eviction (accepted
 * single-instance trade-off; temporary throttling avoids permanent account lockouts).
 */
public class LoginAttemptThrottleService {

    private static final Logger log = LoggerFactory.getLogger(LoginAttemptThrottleService.class);

    private final RateLimitProperties.AuthThrottleConfig config;
    private final Ticker ticker;
    private final Cache<String, AttemptState> attemptsCache;
    private final LongAdder throttleCount = new LongAdder();

    public LoginAttemptThrottleService(RateLimitProperties.AuthThrottleConfig config) {
        this(config, Ticker.systemTicker());
    }

    public LoginAttemptThrottleService(RateLimitProperties.AuthThrottleConfig config, Ticker ticker) {
        this.config = config;
        this.ticker = ticker;
        long ttlMinutes = Math.max(1L, config.getWindowMinutes() + config.getLockoutMinutes());
        this.attemptsCache = Caffeine.newBuilder()
                .maximumSize(config.getMaxCacheSize())
                .expireAfterWrite(Duration.ofMinutes(ttlMinutes))
                .ticker(ticker)
                .recordStats()
                .build();
    }

    public void checkAllowed(String normalizedEmail) {
        String key = hashKey(normalizedEmail);
        AttemptState state = attemptsCache.getIfPresent(key);
        if (state == null) {
            return;
        }
        long nowNanos = ticker.read();
        long waitSeconds = state.remainingLockSeconds(nowNanos);
        if (waitSeconds > 0) {
            throttleCount.increment();
            log.warn("Account login temporarily throttled (retryAfter={}s)", waitSeconds);
            throw new TooManyRequestsException(
                    "Too many failed login attempts. Please wait " + waitSeconds + " seconds before trying again.",
                    waitSeconds
            );
        }
    }

    public void recordFailure(String normalizedEmail) {
        String key = hashKey(normalizedEmail);
        long nowNanos = ticker.read();
        long windowNanos = TimeUnit.MINUTES.toNanos(config.getWindowMinutes());
        long lockoutNanos = TimeUnit.MINUTES.toNanos(config.getLockoutMinutes());
        int maxAttempts = config.getMaxFailedAttempts();

        attemptsCache.asMap().compute(key, (k, existing) -> {
            if (existing == null || nowNanos - existing.windowStartNanos > windowNanos) {
                AttemptState fresh = new AttemptState(nowNanos, 1, 0L);
                if (1 >= maxAttempts) {
                    fresh.lockedUntilNanos = nowNanos + lockoutNanos;
                }
                return fresh;
            }
            if (existing.lockedUntilNanos > nowNanos) {
                return existing;
            }
            int next = existing.failedCount + 1;
            long nextLock = next >= maxAttempts ? nowNanos + lockoutNanos : 0L;
            return new AttemptState(existing.windowStartNanos, next, nextLock);
        });
    }

    public void resetOnSuccess(String normalizedEmail) {
        attemptsCache.invalidate(hashKey(normalizedEmail));
    }

    public long getThrottleCount() {
        return throttleCount.sum();
    }

    private static String hashKey(String rawEmail) {
        String normalized = rawEmail == null ? "" : rawEmail.trim().toLowerCase(Locale.ROOT);
        return "acct:" + OtpCryptoUtil.sha256Hex(normalized);
    }

    private static final class AttemptState {
        final long windowStartNanos;
        final int failedCount;
        volatile long lockedUntilNanos;

        AttemptState(long windowStartNanos, int failedCount, long lockedUntilNanos) {
            this.windowStartNanos = windowStartNanos;
            this.failedCount = failedCount;
            this.lockedUntilNanos = lockedUntilNanos;
        }

        long remainingLockSeconds(long nowNanos) {
            long remaining = lockedUntilNanos - nowNanos;
            if (remaining <= 0) {
                return 0L;
            }
            return Math.max(1L, (remaining + 999_999_999L) / 1_000_000_000L);
        }
    }
}
