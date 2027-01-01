package com.example.practice.security;

import com.example.practice.util.OtpCryptoUtil;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

/**
 * Extracts a one-way SHA-256 hash of the caller's active JWT so OTP challenges
 * and verification tokens stay bound to the authenticated session without storing raw tokens.
 */
public final class SessionTokenUtil {

    private SessionTokenUtil() {}

    public static String extractSessionHash(HttpServletRequest request) {
        String token = null;
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if ("jwt".equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                    token = cookie.getValue();
                    break;
                }
            }
        }
        if (token == null) {
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String candidate = authHeader.substring(7).trim();
                if (!candidate.isEmpty()) {
                    token = candidate;
                }
            }
        }
        return token == null ? null : OtpCryptoUtil.sha256Hex(token);
    }
}
