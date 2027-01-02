package com.example.practice.ratelimit;

import jakarta.servlet.http.HttpServletRequest;

import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Normalizes request URIs and maps every ExpressInventory endpoint to its IP-based
 * and authenticated user-based rate-limit policies.
 */
public class RateLimitPolicyResolver {

    private static final Pattern MULTIPLE_SLASHES = Pattern.compile("/{2,}");
    private static final Pattern SALE_ACTION_CONFIRM = Pattern.compile("^/sales/\\d+/confirm$");
    private static final Pattern SALE_ACTION_CANCEL = Pattern.compile("^/sales/\\d+/cancel$");
    private static final Pattern SALE_ACTION_SWITCH_METHOD = Pattern.compile("^/sales/\\d+/payment-method$");

    public boolean isExcluded(HttpServletRequest request) {
        String method = request.getMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            return true;
        }
        String path = normalizePath(request.getRequestURI());
        return path.equals("/")
                || path.equals("/Health-check")
                || path.equalsIgnoreCase("/health-check")
                || path.equals("/favicon.ico")
                || path.equals("/error")
                || path.startsWith("/swagger-ui")
                || path.startsWith("/v3/api-docs");
    }

    public RateLimitPolicy resolveIpPolicy(HttpServletRequest request) {
        String method = upperMethod(request);
        String path = normalizePath(request.getRequestURI());

        if ("POST".equals(method) && path.equals("/auth/login")) {
            return RateLimitPolicy.IP_LOGIN;
        }
        if ("POST".equals(method) && path.equals("/auth/register")) {
            return RateLimitPolicy.IP_REGISTER;
        }
        if ("POST".equals(method) && (path.equals("/auth/password/otp/send") || path.equals("/auth/register/otp/send"))) {
            return RateLimitPolicy.IP_OTP_SEND;
        }
        if ("POST".equals(method) && (path.equals("/auth/password/otp/verify") || path.equals("/auth/register/otp/verify"))) {
            return RateLimitPolicy.IP_OTP_VERIFY;
        }
        if ("POST".equals(method) && path.equals("/auth/set-password")) {
            return RateLimitPolicy.IP_SET_PASSWORD;
        }
        if ("PUT".equals(method) && path.equals("/auth/change-password")) {
            return RateLimitPolicy.IP_CHANGE_PASSWORD;
        }

        // General unauthenticated / pre-auth protection (including /auth/google & OAuth initiation)
        return RateLimitPolicy.IP_GENERAL;
    }

    /**
     * Returns the category-specific policy for authenticated user requests.
     * Callers always enforce {@link RateLimitPolicy#USER_GENERAL} in addition to this policy.
     */
    public Optional<RateLimitPolicy> resolveUserCategoryPolicy(HttpServletRequest request) {
        String method = upperMethod(request);
        String path = normalizePath(request.getRequestURI());

        // Products
        if (path.equals("/product/search") || path.equals("/product/category")) {
            return Optional.of(RateLimitPolicy.USER_PRODUCT_SEARCH);
        }
        if (path.equals("/product/add")
                || (path.startsWith("/product/upsert/") && "PUT".equals(method))
                || (path.startsWith("/product/") && "DELETE".equals(method))) {
            return Optional.of(RateLimitPolicy.USER_PRODUCT_WRITE);
        }
        if (path.startsWith("/product/") && isReadMethod(method)) {
            return Optional.of(RateLimitPolicy.USER_READ);
        }

        // Sales & Checkout & Payment Confirmation
        if ("POST".equals(method) && path.equals("/sales/initiate")) {
            return Optional.of(RateLimitPolicy.USER_CHECKOUT);
        }
        if ("POST".equals(method) && SALE_ACTION_CONFIRM.matcher(path).matches()) {
            return Optional.of(RateLimitPolicy.USER_PAYMENT_CONFIRM);
        }
        if (("POST".equals(method) && (SALE_ACTION_CANCEL.matcher(path).matches() || path.equals("/sales/create")))
                || ("PATCH".equals(method) && SALE_ACTION_SWITCH_METHOD.matcher(path).matches())) {
            return Optional.of(RateLimitPolicy.USER_SALE_WRITE);
        }
        if ((path.equals("/sales") || path.startsWith("/sales/")) && isReadMethod(method)) {
            return Optional.of(RateLimitPolicy.USER_READ);
        }

        // Payments history (read)
        if ((path.equals("/payments") || path.startsWith("/payments/")) && isReadMethod(method)) {
            return Optional.of(RateLimitPolicy.USER_READ);
        }

        // Settings & Password management
        if (path.equals("/auth/set-password")
                || path.equals("/auth/change-password")
                || path.equals("/auth/password/otp/send")
                || path.equals("/auth/password/otp/verify")) {
            return Optional.of(RateLimitPolicy.USER_PASSWORD);
        }
        if (path.equals("/payment-settings") && ("PUT".equals(method) || "PATCH".equals(method))) {
            return Optional.of(RateLimitPolicy.USER_PAYMENT_SETTINGS);
        }
        if (path.equals("/payment-settings") && isReadMethod(method)) {
            return Optional.of(RateLimitPolicy.USER_READ);
        }

        // Demo preferences
        if (path.equals("/api/users/preferences/demo") && "PATCH".equals(method)) {
            return Optional.of(RateLimitPolicy.USER_DEMO_PREFERENCE);
        }

        // /auth/me, /auth/security, /auth/logout -> covered by USER_GENERAL (and /auth/security read)
        if (path.equals("/auth/security") && isReadMethod(method)) {
            return Optional.of(RateLimitPolicy.USER_READ);
        }

        return Optional.empty();
    }

    public static String normalizePath(String rawUri) {
        if (rawUri == null || rawUri.isBlank()) {
            return "/";
        }
        // Strip matrix/path parameters (;jsessionid=...) to prevent bypasses
        int semi = rawUri.indexOf(';');
        String path = semi >= 0 ? rawUri.substring(0, semi) : rawUri;
        // Collapse consecutive slashes
        path = MULTIPLE_SLASHES.matcher(path).replaceAll("/");
        // Strip trailing slash except for root
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        return path;
    }

    private static boolean isReadMethod(String method) {
        return "GET".equals(method) || "HEAD".equals(method);
    }

    private static String upperMethod(HttpServletRequest request) {
        String method = request.getMethod();
        return method == null ? "GET" : method.toUpperCase(Locale.ROOT);
    }
}
