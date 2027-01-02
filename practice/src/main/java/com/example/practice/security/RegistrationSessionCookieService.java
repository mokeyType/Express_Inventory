package com.example.practice.security;

import com.example.practice.util.OtpCryptoUtil;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Manages the short-lived HttpOnly cookie binding unauthenticated email-verification
 * OTP challenges and registration verification tokens to the same browser session.
 */
@Component
public class RegistrationSessionCookieService {

    public static final String COOKIE_NAME = "reg_session";
    private static final Duration COOKIE_TTL = Duration.ofMinutes(15);

    @Value("${app.security.cookies.secure:true}")
    private boolean secureCookies;

    @Value("${app.security.cookies.same-site:None}")
    private String sameSite;

    public String getOrCreateSessionHash(HttpServletRequest request, HttpServletResponse response) {
        String existing = readCookie(request);
        if (existing != null && !existing.isBlank()) {
            return OtpCryptoUtil.sha256Hex(existing);
        }
        String raw = OtpCryptoUtil.generateOpaqueToken();
        ResponseCookie cookie = ResponseCookie.from(COOKIE_NAME, raw)
                .path("/")
                .httpOnly(true)
                .secure(secureCookies)
                .sameSite(sameSite)
                .maxAge(COOKIE_TTL)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
        return OtpCryptoUtil.sha256Hex(raw);
    }

    public String extractSessionHash(HttpServletRequest request) {
        String existing = readCookie(request);
        if (existing == null || existing.isBlank()) {
            return null;
        }
        return OtpCryptoUtil.sha256Hex(existing);
    }

    public void clearCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(COOKIE_NAME, "")
                .path("/")
                .httpOnly(true)
                .secure(secureCookies)
                .sameSite(sameSite)
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private String readCookie(HttpServletRequest request) {
        if (request == null || request.getCookies() == null) {
            return null;
        }
        for (Cookie cookie : request.getCookies()) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
