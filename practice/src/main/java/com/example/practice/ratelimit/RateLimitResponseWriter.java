package com.example.practice.ratelimit;

import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * Standardized HTTP 429 JSON error writer for servlet filters.
 * Never exposes internal bucket keys, user IDs, IPs, or account existence.
 */
public final class RateLimitResponseWriter {

    private RateLimitResponseWriter() {}

    public static void writeTooManyRequests(
            HttpServletResponse response,
            long retryAfterSeconds
    ) throws IOException {
        long safeRetry = Math.max(1L, retryAfterSeconds);
        response.setStatus(429);
        response.setHeader("Retry-After", String.valueOf(safeRetry));
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(
                "{\"status\":429,"
                        + "\"code\":\"RATE_LIMIT_EXCEEDED\","
                        + "\"message\":\"Too many requests. Please wait " + safeRetry + " seconds before trying again.\","
                        + "\"retryAfterSeconds\":" + safeRetry
                        + "}"
        );
        response.getWriter().flush();
    }
}
