package com.example.practice.ratelimit;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.github.benmanes.caffeine.cache.Ticker;
import com.github.benmanes.caffeine.cache.stats.CacheStats;
import io.github.bucket4j.Bucket;

import java.time.Duration;
import java.util.function.Function;

/**
 * Bounded, thread-safe, in-memory Bucket4j storage backed by two independent Caffeine caches
 * (general traffic vs. auth/OTP traffic) so high-cardinality API bursts cannot evict
 * sensitive authentication buckets.
 */
public class CaffeineBucketStore implements BucketStore {

    private final Cache<String, Bucket> generalCache;
    private final Cache<String, Bucket> authCache;

    public CaffeineBucketStore(RateLimitProperties.CacheConfig config) {
        this(config, Ticker.systemTicker());
    }

    public CaffeineBucketStore(RateLimitProperties.CacheConfig config, Ticker ticker) {
        this.generalCache = Caffeine.newBuilder()
                .maximumSize(config.getGeneralMaxSize())
                .expireAfterAccess(Duration.ofMinutes(config.getGeneralExpireMinutes()))
                .ticker(ticker)
                .recordStats()
                .build();

        this.authCache = Caffeine.newBuilder()
                .maximumSize(config.getAuthMaxSize())
                .expireAfterAccess(Duration.ofMinutes(config.getAuthExpireMinutes()))
                .ticker(ticker)
                .recordStats()
                .build();
    }

    @Override
    public Bucket getOrCreate(String key, RateLimitPolicy policy, Function<String, Bucket> factory) {
        Cache<String, Bucket> target = policy.isAuthSensitive() ? authCache : generalCache;
        return target.get(key, factory);
    }

    @Override
    public long estimatedSize(boolean authSensitive) {
        return authSensitive ? authCache.estimatedSize() : generalCache.estimatedSize();
    }

    @Override
    public CacheStats stats(boolean authSensitive) {
        return authSensitive ? authCache.stats() : generalCache.stats();
    }

    public void cleanUp() {
        generalCache.cleanUp();
        authCache.cleanUp();
    }
}
