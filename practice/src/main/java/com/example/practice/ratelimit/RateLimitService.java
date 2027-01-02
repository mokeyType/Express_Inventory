package com.example.practice.ratelimit;

import com.github.benmanes.caffeine.cache.stats.CacheStats;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import io.github.bucket4j.TimeMeter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.EnumMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.LongAdder;

/**
 * Centralized Bucket4j token-bucket service backed by {@link BucketStore}.
 * Keeps low-cardinality per-policy counters and sampled warning logs (never logs IPs, emails,
 * user IDs, OTPs, JWTs, or bucket keys).
 */
public class RateLimitService {

    private static final Logger log = LoggerFactory.getLogger(RateLimitService.class);
    private static final long LOG_SAMPLE_INTERVAL = 25;

    private final RateLimitProperties properties;
    private final BucketStore bucketStore;
    private final TimeMeter timeMeter;
    private final ConcurrentHashMap<RateLimitPolicy, LongAdder> rejectionCounts = new ConcurrentHashMap<>();

    public RateLimitService(RateLimitProperties properties, BucketStore bucketStore) {
        this(properties, bucketStore, TimeMeter.SYSTEM_MILLISECONDS);
    }

    public RateLimitService(RateLimitProperties properties, BucketStore bucketStore, TimeMeter timeMeter) {
        this.properties = properties;
        this.bucketStore = bucketStore;
        this.timeMeter = timeMeter;
    }

    public boolean isEnabled() {
        return properties.isEnabled();
    }

    public RateLimitDecision tryConsumeIp(String clientIp, RateLimitPolicy policy) {
        if (!properties.isEnabled()) {
            return RateLimitDecision.permit(policy, Long.MAX_VALUE);
        }
        String key = "ip:" + clientIp + ":" + policy.name();
        return consume(key, policy);
    }

    public RateLimitDecision tryConsumeUser(int userId, RateLimitPolicy policy) {
        if (!properties.isEnabled()) {
            return RateLimitDecision.permit(policy, Long.MAX_VALUE);
        }
        String key = "user:" + userId + ":" + policy.name();
        return consume(key, policy);
    }

    public RateLimitDecision tryConsumeEmail(String normalizedEmail, RateLimitPolicy policy) {
        if (!properties.isEnabled()) {
            return RateLimitDecision.permit(policy, Long.MAX_VALUE);
        }
        String emailHash = com.example.practice.util.OtpCryptoUtil.sha256Hex(
                normalizedEmail == null ? "" : normalizedEmail.trim().toLowerCase()
        );
        return consume("email:" + emailHash + ":" + policy.name(), policy);
    }

    public RateLimitDecision tryConsumeGlobalEmail() {
        if (!properties.getEmail().isEnabled()) {
            return RateLimitDecision.permit(RateLimitPolicy.GLOBAL_EMAIL_SEND, Long.MAX_VALUE);
        }
        return consume("global:smtp:email-send", RateLimitPolicy.GLOBAL_EMAIL_SEND);
    }

    private RateLimitDecision consume(String key, RateLimitPolicy policy) {
        RateLimitProperties.PolicySpec spec = properties.specFor(policy);
        Bucket bucket = bucketStore.getOrCreate(key, policy, ignored -> createBucket(spec));
        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            return RateLimitDecision.permit(policy, probe.getRemainingTokens());
        }

        long retryAfterSeconds = nanosToCeilingSeconds(probe.getNanosToWaitForRefill());
        recordRejection(policy, retryAfterSeconds);
        return RateLimitDecision.reject(policy, retryAfterSeconds);
    }

    private Bucket createBucket(RateLimitProperties.PolicySpec spec) {
        Bandwidth limit = Bandwidth.builder()
                .capacity(spec.getCapacity())
                .refillGreedy(spec.getRefillTokens(), spec.refillPeriod())
                .build();
        return Bucket.builder()
                .addLimit(limit)
                .withCustomTimePrecision(timeMeter)
                .build();
    }

    private void recordRejection(RateLimitPolicy policy, long retryAfterSeconds) {
        LongAdder counter = rejectionCounts.computeIfAbsent(policy, k -> new LongAdder());
        counter.increment();
        long count = counter.sum();
        if (count == 1 || count % LOG_SAMPLE_INTERVAL == 0) {
            log.warn("Rate limit exceeded for policy={} (totalRejections={}, retryAfter={}s)",
                    policy.getMetricKey(), count, retryAfterSeconds);
        }
    }

    private static long nanosToCeilingSeconds(long nanos) {
        if (nanos <= 0) {
            return 1L;
        }
        return Math.max(1L, (nanos + 999_999_999L) / 1_000_000_000L);
    }

    public Map<RateLimitPolicy, Long> getRejectionSnapshot() {
        Map<RateLimitPolicy, Long> snapshot = new EnumMap<>(RateLimitPolicy.class);
        rejectionCounts.forEach((policy, adder) -> snapshot.put(policy, adder.sum()));
        return snapshot;
    }

    public long getCacheSize(boolean authSensitive) {
        return bucketStore.estimatedSize(authSensitive);
    }

    public CacheStats getCacheStats(boolean authSensitive) {
        return bucketStore.stats(authSensitive);
    }
}
