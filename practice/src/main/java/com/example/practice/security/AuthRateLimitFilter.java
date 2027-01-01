package com.example.practice.security;

import com.example.practice.ratelimit.ClientIpResolver;
import com.example.practice.ratelimit.RateLimitDecision;
import com.example.practice.ratelimit.RateLimitPolicy;
import com.example.practice.ratelimit.RateLimitPolicyResolver;
import com.example.practice.ratelimit.RateLimitResponseWriter;
import com.example.practice.ratelimit.RateLimitService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Pre-authentication IP-based rate-limiting filter backed by Bucket4j + Caffeine.
 * Replaces the previous ConcurrentHashMap fixed-window counter implementation.
 * Registered explicitly in {@link WebConfig} (no @Component) to avoid duplicate registration.
 */
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private final RateLimitService rateLimitService;
    private final ClientIpResolver clientIpResolver;
    private final RateLimitPolicyResolver policyResolver;

    public AuthRateLimitFilter(
            RateLimitService rateLimitService,
            ClientIpResolver clientIpResolver,
            RateLimitPolicyResolver policyResolver
    ) {
        this.rateLimitService = rateLimitService;
        this.clientIpResolver = clientIpResolver;
        this.policyResolver = policyResolver;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return policyResolver.isExcluded(request);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (!rateLimitService.isEnabled()) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = clientIpResolver.resolve(request);
        RateLimitPolicy specificPolicy = policyResolver.resolveIpPolicy(request);

        // Enforce specific auth/OTP IP policy (or IP_GENERAL for all other routes).
        RateLimitDecision decision = rateLimitService.tryConsumeIp(clientIp, specificPolicy);
        if (!decision.allowed()) {
            RateLimitResponseWriter.writeTooManyRequests(response, decision.retryAfterSeconds());
            return;
        }

        filterChain.doFilter(request, response);
    }
}
