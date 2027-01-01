package com.example.practice.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Lightweight in-memory rate limiter for authentication and password management endpoints.
 * Bounds map size by pruning expired windows periodically.
 */
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(AuthRateLimitFilter.class);
    private static final long WINDOW_MS = 60_000L;
    private static final int MAX_ENTRIES_BEFORE_PRUNE = 2_000;

    private static final Map<String, Integer> LIMITS = Map.of(
            "/auth/login", 20,
            "/auth/register", 15,
            "/auth/set-password", 10,
            "/auth/change-password", 10,
            "/auth/password/otp/send", 10,
            "/auth/password/otp/verify", 15
    );

    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        Integer limit = LIMITS.get(request.getRequestURI());
        if (limit == null || "OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        long now = System.currentTimeMillis();
        if (buckets.size() > MAX_ENTRIES_BEFORE_PRUNE) {
            buckets.entrySet().removeIf(entry -> now - entry.getValue().windowStart > WINDOW_MS);
        }

        String key = resolveClientIp(request) + ":" + request.getRequestURI();
        Bucket bucket = buckets.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStart > WINDOW_MS) {
                return new Bucket(now);
            }
            return existing;
        });

        int count = bucket.count.incrementAndGet();
        if (count > limit) {
            log.warn("Rate limit exceeded for {}", request.getRequestURI());
            response.setStatus(429);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write(
                    "{\"status\":429,\"message\":\"Too many requests. Please wait a minute and try again.\"}"
            );
            response.getWriter().flush();
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private static final class Bucket {
        final long windowStart;
        final AtomicInteger count = new AtomicInteger(0);

        Bucket(long windowStart) {
            this.windowStart = windowStart;
        }
    }
}
