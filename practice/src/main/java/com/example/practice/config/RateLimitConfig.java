package com.example.practice.config;

import com.example.practice.ratelimit.BucketStore;
import com.example.practice.ratelimit.CaffeineBucketStore;
import com.example.practice.ratelimit.ClientIpResolver;
import com.example.practice.ratelimit.LoginAttemptThrottleService;
import com.example.practice.ratelimit.RateLimitPolicyResolver;
import com.example.practice.ratelimit.RateLimitProperties;
import com.example.practice.ratelimit.RateLimitService;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(RateLimitProperties.class)
public class RateLimitConfig {

    @Bean
    public BucketStore bucketStore(RateLimitProperties properties) {
        return new CaffeineBucketStore(properties.getCache());
    }

    @Bean
    public RateLimitService rateLimitService(RateLimitProperties properties, BucketStore bucketStore) {
        return new RateLimitService(properties, bucketStore);
    }

    @Bean
    public ClientIpResolver clientIpResolver(RateLimitProperties properties) {
        return new ClientIpResolver(properties.getTrustedProxy().getForwardedHops());
    }

    @Bean
    public RateLimitPolicyResolver rateLimitPolicyResolver() {
        return new RateLimitPolicyResolver();
    }

    @Bean
    public LoginAttemptThrottleService loginAttemptThrottleService(RateLimitProperties properties) {
        return new LoginAttemptThrottleService(properties.getAuthentication());
    }
}
