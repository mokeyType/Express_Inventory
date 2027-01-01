package com.example.practice.ratelimit;

import com.github.benmanes.caffeine.cache.Ticker;
import io.github.bucket4j.TimeMeter;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RateLimitServiceTest {

    private static final class FakeClock implements TimeMeter, Ticker {
        private final AtomicLong nanos = new AtomicLong(0);

        void advanceSeconds(long seconds) {
            nanos.addAndGet(TimeUnit.SECONDS.toNanos(seconds));
        }

        @Override
        public long currentTimeNanos() {
            return nanos.get();
        }

        @Override
        public boolean isWallClockBased() {
            return false;
        }

        @Override
        public long read() {
            return nanos.get();
        }
    }

    @Test
    void enforcesTokenBucketWithDeterministicRefillAndIndependentBuckets() {
        FakeClock clock = new FakeClock();
        RateLimitProperties props = new RateLimitProperties();
        props.setIpLogin(new RateLimitProperties.PolicySpec(2, 2, 60));

        CaffeineBucketStore store = new CaffeineBucketStore(props.getCache(), clock);
        RateLimitService service = new RateLimitService(props, store, clock);

        // IP 1 consumes 2 tokens, 3rd is rejected with retryAfter > 0
        assertTrue(service.tryConsumeIp("192.0.2.1", RateLimitPolicy.IP_LOGIN).allowed());
        assertTrue(service.tryConsumeIp("192.0.2.1", RateLimitPolicy.IP_LOGIN).allowed());
        RateLimitDecision blocked = service.tryConsumeIp("192.0.2.1", RateLimitPolicy.IP_LOGIN);
        assertFalse(blocked.allowed());
        assertTrue(blocked.retryAfterSeconds() >= 1);

        // IP 2 has an independent bucket
        assertTrue(service.tryConsumeIp("192.0.2.2", RateLimitPolicy.IP_LOGIN).allowed());

        // Refill after 30 seconds restores 1 token (2 tokens per 60s greedy refill)
        clock.advanceSeconds(30);
        assertTrue(service.tryConsumeIp("192.0.2.1", RateLimitPolicy.IP_LOGIN).allowed());
        assertFalse(service.tryConsumeIp("192.0.2.1", RateLimitPolicy.IP_LOGIN).allowed());
    }

    @Test
    void concurrentRequestsCannotExceedBucketCapacity() throws Exception {
        FakeClock clock = new FakeClock();
        RateLimitProperties props = new RateLimitProperties();
        props.setUserCheckout(new RateLimitProperties.PolicySpec(5, 5, 60));

        CaffeineBucketStore store = new CaffeineBucketStore(props.getCache(), clock);
        RateLimitService service = new RateLimitService(props, store, clock);

        int threads = 20;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Boolean>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                start.await();
                return service.tryConsumeUser(101, RateLimitPolicy.USER_CHECKOUT).allowed();
            }));
        }
        start.countDown();

        int allowed = 0;
        for (Future<Boolean> f : futures) {
            if (f.get(5, TimeUnit.SECONDS)) {
                allowed++;
            }
        }
        pool.shutdownNow();

        assertEquals(5, allowed);
    }

    @Test
    void caffeineCacheIsBoundedAndExpiresInactiveEntries() {
        FakeClock clock = new FakeClock();
        RateLimitProperties props = new RateLimitProperties();
        props.getCache().setGeneralMaxSize(50);
        props.getCache().setGeneralExpireMinutes(10);

        CaffeineBucketStore store = new CaffeineBucketStore(props.getCache(), clock);
        RateLimitService service = new RateLimitService(props, store, clock);

        for (int i = 0; i < 200; i++) {
            service.tryConsumeUser(i, RateLimitPolicy.USER_GENERAL);
        }
        store.cleanUp();
        assertTrue(store.estimatedSize(false) <= 50);

        // Advance past expireAfterAccess -> inactive entries evicted
        clock.advanceSeconds(TimeUnit.MINUTES.toSeconds(11));
        store.cleanUp();
        assertEquals(0, store.estimatedSize(false));
    }

    @Test
    void globalEmailSafetyCapProtectsSharedSmtp() {
        FakeClock clock = new FakeClock();
        RateLimitProperties props = new RateLimitProperties();
        props.getEmail().setGlobalCapacity(2);
        props.getEmail().setGlobalRefillTokens(2);
        props.getEmail().setGlobalRefillPeriodSeconds(60);

        CaffeineBucketStore store = new CaffeineBucketStore(props.getCache(), clock);
        RateLimitService service = new RateLimitService(props, store, clock);

        assertTrue(service.tryConsumeGlobalEmail().allowed());
        assertTrue(service.tryConsumeGlobalEmail().allowed());
        assertFalse(service.tryConsumeGlobalEmail().allowed());
    }
}
