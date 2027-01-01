package com.example.practice.ratelimit;

import com.example.practice.exception.TooManyRequestsException;
import com.github.benmanes.caffeine.cache.Ticker;
import org.junit.jupiter.api.Test;

import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptThrottleServiceTest {

    @Test
    void throttlesAfterFiveFailuresResetsOnSuccessAndExpiresAfterLockout() {
        AtomicLong nanos = new AtomicLong(0);
        Ticker ticker = nanos::get;

        RateLimitProperties.AuthThrottleConfig cfg = new RateLimitProperties.AuthThrottleConfig();
        cfg.setMaxFailedAttempts(5);
        cfg.setWindowMinutes(5);
        cfg.setLockoutMinutes(5);

        LoginAttemptThrottleService throttle = new LoginAttemptThrottleService(cfg, ticker);
        String email = "shop@example.com";

        for (int i = 0; i < 4; i++) {
            throttle.recordFailure(email);
            assertDoesNotThrow(() -> throttle.checkAllowed(email));
        }
        throttle.recordFailure(email);

        TooManyRequestsException ex = assertThrows(TooManyRequestsException.class, () -> throttle.checkAllowed(email));
        assertTrue(ex.getRetryAfterSeconds() > 0);

        // Other accounts remain unaffected
        assertDoesNotThrow(() -> throttle.checkAllowed("other@example.com"));

        // After lockout elapses, account is automatically allowed again (no permanent lockout)
        nanos.addAndGet(TimeUnit.MINUTES.toNanos(6));
        assertDoesNotThrow(() -> throttle.checkAllowed(email));

        // Reset on success clears partial failure counter
        throttle.recordFailure(email);
        throttle.recordFailure(email);
        throttle.resetOnSuccess(email);
        throttle.recordFailure(email);
        throttle.recordFailure(email);
        throttle.recordFailure(email);
        assertDoesNotThrow(() -> throttle.checkAllowed(email));
    }
}
