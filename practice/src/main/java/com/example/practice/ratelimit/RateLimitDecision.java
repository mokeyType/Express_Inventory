package com.example.practice.ratelimit;

/**
 * Immutable decision returned by {@link RateLimitService}.
 */
public record RateLimitDecision(
        boolean allowed,
        long remainingTokens,
        long retryAfterSeconds,
        RateLimitPolicy policy
) {
    public static RateLimitDecision permit(RateLimitPolicy policy, long remainingTokens) {
        return new RateLimitDecision(true, remainingTokens, 0, policy);
    }

    public static RateLimitDecision reject(RateLimitPolicy policy, long retryAfterSeconds) {
        return new RateLimitDecision(false, 0, Math.max(1, retryAfterSeconds), policy);
    }
}
