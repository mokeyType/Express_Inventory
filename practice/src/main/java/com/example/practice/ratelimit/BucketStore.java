package com.example.practice.ratelimit;

import com.github.benmanes.caffeine.cache.stats.CacheStats;
import io.github.bucket4j.Bucket;

import java.util.function.Function;

/**
 * Storage abstraction isolating Bucket4j bucket lifecycle so a distributed store
 * can replace local JVM Caffeine storage in the future without changing callers.
 */
public interface BucketStore {

    Bucket getOrCreate(String key, RateLimitPolicy policy, Function<String, Bucket> factory);

    long estimatedSize(boolean authSensitive);

    CacheStats stats(boolean authSensitive);
}
