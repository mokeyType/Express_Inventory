package com.example.practice.ratelimit;

/**
 * Named rate-limit policies across IP, authenticated user, and shared SMTP scopes.
 */
public enum RateLimitPolicy {
    // IP-based (pre-auth / unauthenticated)
    IP_GENERAL("ip:general", true),
    IP_LOGIN("ip:login", true),
    IP_REGISTER("ip:register", true),
    IP_OTP_SEND("ip:otp-send", true),
    IP_OTP_VERIFY("ip:otp-verify", true),
    IP_SET_PASSWORD("ip:set-password", true),
    IP_CHANGE_PASSWORD("ip:change-password", true),

    // Authenticated user-based (post-JWT)
    USER_GENERAL("user:general", false),
    USER_READ("user:read", false),
    USER_PRODUCT_SEARCH("user:product-search", false),
    USER_PRODUCT_WRITE("user:product-write", false),
    USER_SALE_WRITE("user:sale-write", false),
    USER_CHECKOUT("user:checkout", false),
    USER_PAYMENT_CONFIRM("user:payment-confirmation", false),
    USER_PASSWORD("user:password", true),
    USER_PAYMENT_SETTINGS("user:payment-settings", true),
    USER_DEMO_PREFERENCE("user:demo-preference", false),

    // Email-bound pre-account OTP safety cap
    EMAIL_REGISTER_OTP_SEND("email:register-otp-send", true),

    // Shared SMTP safety cap across all users
    GLOBAL_EMAIL_SEND("global:email-send", true);

    private final String metricKey;
    private final boolean authSensitive;

    RateLimitPolicy(String metricKey, boolean authSensitive) {
        this.metricKey = metricKey;
        this.authSensitive = authSensitive;
    }

    public String getMetricKey() {
        return metricKey;
    }

    public boolean isAuthSensitive() {
        return authSensitive;
    }
}
