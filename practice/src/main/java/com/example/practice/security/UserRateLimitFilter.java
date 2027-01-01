package com.example.practice.security;

import com.example.practice.Entity.User;
import com.example.practice.ratelimit.RateLimitDecision;
import com.example.practice.ratelimit.RateLimitPolicy;
import com.example.practice.ratelimit.RateLimitPolicyResolver;
import com.example.practice.ratelimit.RateLimitResponseWriter;
import com.example.practice.ratelimit.RateLimitService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;

/**
 * Post-authentication per-user rate-limiting filter backed by Bucket4j + Caffeine.
 * Always resolves the user ID from the validated SecurityContext principal (never from
 * headers, params, or body). Applies both {@link RateLimitPolicy#USER_GENERAL} and any
 * category-specific policy without double-counting the same policy.
 * Registered explicitly in {@link WebConfig} (no @Component) to avoid duplicate registration.
 */
public class UserRateLimitFilter extends OncePerRequestFilter {

    private final RateLimitService rateLimitService;
    private final RateLimitPolicyResolver policyResolver;

    public UserRateLimitFilter(
            RateLimitService rateLimitService,
            RateLimitPolicyResolver policyResolver
    ) {
        this.rateLimitService = rateLimitService;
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

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof User user)) {
            filterChain.doFilter(request, response);
            return;
        }

        int userId = user.getId();

        // 1. Check general authenticated user allowance first
        RateLimitDecision generalDecision = rateLimitService.tryConsumeUser(userId, RateLimitPolicy.USER_GENERAL);
        if (!generalDecision.allowed()) {
            RateLimitResponseWriter.writeTooManyRequests(response, generalDecision.retryAfterSeconds());
            return;
        }

        // 2. Check category-specific allowance (independent bucket)
        Optional<RateLimitPolicy> categoryOpt = policyResolver.resolveUserCategoryPolicy(request);
        if (categoryOpt.isPresent()) {
            RateLimitDecision categoryDecision = rateLimitService.tryConsumeUser(userId, categoryOpt.get());
            if (!categoryDecision.allowed()) {
                RateLimitResponseWriter.writeTooManyRequests(response, categoryDecision.retryAfterSeconds());
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
