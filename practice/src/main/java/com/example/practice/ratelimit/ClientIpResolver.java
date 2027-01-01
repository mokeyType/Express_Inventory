package com.example.practice.ratelimit;

import jakarta.servlet.http.HttpServletRequest;

import java.net.InetAddress;
import java.net.UnknownHostException;

/**
 * Centralized, spoofing-resistant client IP resolver.
 *
 * <p>On Render (and standard single-hop reverse proxies), the edge proxy appends the real
 * client IP to the RIGHT side of {@code X-Forwarded-For}. Trusting the leftmost entry allows
 * attackers to spoof arbitrary IPs by sending their own {@code X-Forwarded-For} header.
 * We therefore walk {@code forwardedHops} entries from the RIGHT, validate/normalize the
 * IPv4/IPv6 literal, and fall back conservatively to {@code request.getRemoteAddr()} if the
 * header is missing, malformed, or trusted forwarding is disabled ({@code forwardedHops == 0}).
 */
public class ClientIpResolver {

    private static final String X_FORWARDED_FOR = "X-Forwarded-For";
    private final int forwardedHops;

    public ClientIpResolver(int forwardedHops) {
        this.forwardedHops = Math.max(0, forwardedHops);
    }

    public String resolve(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        if (forwardedHops > 0) {
            String header = request.getHeader(X_FORWARDED_FOR);
            if (header != null && !header.isBlank()) {
                String[] parts = header.split(",");
                int targetIndex = parts.length - forwardedHops;
                if (targetIndex >= 0 && targetIndex < parts.length) {
                    String candidate = normalizeIp(parts[targetIndex]);
                    if (candidate != null) {
                        return candidate;
                    }
                }
            }
        }

        String remote = normalizeIp(request.getRemoteAddr());
        return remote != null ? remote : "unknown";
    }

    static String normalizeIp(String raw) {
        if (raw == null) {
            return null;
        }
        String value = raw.trim();
        if (value.isEmpty()) {
            return null;
        }

        // Strip IPv6 brackets and optional port: [2001:db8::1]:8080 -> 2001:db8::1
        if (value.startsWith("[")) {
            int closing = value.indexOf(']');
            if (closing <= 1) {
                return null;
            }
            value = value.substring(1, closing);
        } else {
            // Strip port from IPv4 literal: 203.0.113.5:54321 -> 203.0.113.5
            int firstColon = value.indexOf(':');
            if (firstColon > 0 && firstColon == value.lastIndexOf(':')) {
                value = value.substring(0, firstColon);
            }
        }

        // Reject IPv6 zone suffixes if malformed or strip harmlessly
        int zoneIdx = value.indexOf('%');
        if (zoneIdx > 0) {
            value = value.substring(0, zoneIdx);
        }

        // Strictly accept numeric IPv4/IPv6 literals only (never perform DNS lookups!)
        if (!isLikelyIpLiteral(value)) {
            return null;
        }

        try {
            InetAddress addr = InetAddress.getByName(value);
            return addr.getHostAddress();
        } catch (UnknownHostException ex) {
            return null;
        }
    }

    private static boolean isLikelyIpLiteral(String value) {
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            boolean hexOrSep = (c >= '0' && c <= '9')
                    || (c >= 'a' && c <= 'f')
                    || (c >= 'A' && c <= 'F')
                    || c == '.'
                    || c == ':';
            if (!hexOrSep) {
                return false;
            }
        }
        return value.indexOf('.') >= 0 || value.indexOf(':') >= 0;
    }
}
