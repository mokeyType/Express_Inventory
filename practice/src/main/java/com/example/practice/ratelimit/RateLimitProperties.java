package com.example.practice.ratelimit;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;

/**
 * Type-safe configurable rate-limit policies backed by Bucket4j + Caffeine.
 * Disabling {@code enabled} turns off general in-memory API limits without disabling
 * persistent database-backed OTP rules in VerificationService.
 */
@Validated
@ConfigurationProperties(prefix = "rate-limit")
public class RateLimitProperties {

    private boolean enabled = true;

    @Valid
    private CacheConfig cache = new CacheConfig();

    @Valid
    private TrustedProxyConfig trustedProxy = new TrustedProxyConfig();

    @Valid
    private AuthThrottleConfig authentication = new AuthThrottleConfig();

    @Valid
    private EmailSafetyConfig email = new EmailSafetyConfig();

    // IP policies (capacity, refillTokens, refillPeriodSeconds)
    @Valid private PolicySpec ipGeneral = new PolicySpec(40, 120, 60);
    @Valid private PolicySpec ipLogin = new PolicySpec(10, 20, 300);
    @Valid private PolicySpec ipRegister = new PolicySpec(5, 5, 900);
    @Valid private PolicySpec ipOtpSend = new PolicySpec(5, 20, 3600);
    @Valid private PolicySpec ipOtpVerify = new PolicySpec(10, 15, 60);
    @Valid private PolicySpec ipSetPassword = new PolicySpec(5, 10, 60);
    @Valid private PolicySpec ipChangePassword = new PolicySpec(5, 10, 60);
    @Valid private PolicySpec emailRegisterOtpSend = new PolicySpec(2, 5, 3600);

    // Authenticated user policies
    @Valid private PolicySpec userGeneral = new PolicySpec(100, 300, 60);
    @Valid private PolicySpec userRead = new PolicySpec(40, 120, 60);
    @Valid private PolicySpec userProductSearch = new PolicySpec(40, 120, 60);
    @Valid private PolicySpec userProductWrite = new PolicySpec(20, 60, 60);
    @Valid private PolicySpec userSaleWrite = new PolicySpec(20, 60, 60);
    @Valid private PolicySpec userCheckout = new PolicySpec(10, 30, 60);
    @Valid private PolicySpec userPaymentConfirm = new PolicySpec(10, 30, 60);
    @Valid private PolicySpec userPassword = new PolicySpec(5, 5, 900);
    @Valid private PolicySpec userPaymentSettings = new PolicySpec(5, 5, 900);
    @Valid private PolicySpec userDemoPreference = new PolicySpec(10, 20, 60);

    public PolicySpec specFor(RateLimitPolicy policy) {
        return switch (policy) {
            case IP_GENERAL -> ipGeneral;
            case IP_LOGIN -> ipLogin;
            case IP_REGISTER -> ipRegister;
            case IP_OTP_SEND -> ipOtpSend;
            case IP_OTP_VERIFY -> ipOtpVerify;
            case IP_SET_PASSWORD -> ipSetPassword;
            case IP_CHANGE_PASSWORD -> ipChangePassword;
            case USER_GENERAL -> userGeneral;
            case USER_READ -> userRead;
            case USER_PRODUCT_SEARCH -> userProductSearch;
            case USER_PRODUCT_WRITE -> userProductWrite;
            case USER_SALE_WRITE -> userSaleWrite;
            case USER_CHECKOUT -> userCheckout;
            case USER_PAYMENT_CONFIRM -> userPaymentConfirm;
            case USER_PASSWORD -> userPassword;
            case USER_PAYMENT_SETTINGS -> userPaymentSettings;
            case USER_DEMO_PREFERENCE -> userDemoPreference;
            case EMAIL_REGISTER_OTP_SEND -> emailRegisterOtpSend;
            case GLOBAL_EMAIL_SEND -> new PolicySpec(
                    email.getGlobalCapacity(),
                    email.getGlobalRefillTokens(),
                    email.getGlobalRefillPeriodSeconds()
            );
        };
    }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public CacheConfig getCache() { return cache; }
    public void setCache(CacheConfig cache) { this.cache = cache; }

    public TrustedProxyConfig getTrustedProxy() { return trustedProxy; }
    public void setTrustedProxy(TrustedProxyConfig trustedProxy) { this.trustedProxy = trustedProxy; }

    public AuthThrottleConfig getAuthentication() { return authentication; }
    public void setAuthentication(AuthThrottleConfig authentication) { this.authentication = authentication; }

    public EmailSafetyConfig getEmail() { return email; }
    public void setEmail(EmailSafetyConfig email) { this.email = email; }

    public PolicySpec getIpGeneral() { return ipGeneral; }
    public void setIpGeneral(PolicySpec ipGeneral) { this.ipGeneral = ipGeneral; }
    public PolicySpec getIpLogin() { return ipLogin; }
    public void setIpLogin(PolicySpec ipLogin) { this.ipLogin = ipLogin; }
    public PolicySpec getIpRegister() { return ipRegister; }
    public void setIpRegister(PolicySpec ipRegister) { this.ipRegister = ipRegister; }
    public PolicySpec getIpOtpSend() { return ipOtpSend; }
    public void setIpOtpSend(PolicySpec ipOtpSend) { this.ipOtpSend = ipOtpSend; }
    public PolicySpec getIpOtpVerify() { return ipOtpVerify; }
    public void setIpOtpVerify(PolicySpec ipOtpVerify) { this.ipOtpVerify = ipOtpVerify; }
    public PolicySpec getIpSetPassword() { return ipSetPassword; }
    public void setIpSetPassword(PolicySpec ipSetPassword) { this.ipSetPassword = ipSetPassword; }
    public PolicySpec getIpChangePassword() { return ipChangePassword; }
    public void setIpChangePassword(PolicySpec ipChangePassword) { this.ipChangePassword = ipChangePassword; }
    public PolicySpec getEmailRegisterOtpSend() { return emailRegisterOtpSend; }
    public void setEmailRegisterOtpSend(PolicySpec emailRegisterOtpSend) { this.emailRegisterOtpSend = emailRegisterOtpSend; }

    public PolicySpec getUserGeneral() { return userGeneral; }
    public void setUserGeneral(PolicySpec userGeneral) { this.userGeneral = userGeneral; }
    public PolicySpec getUserRead() { return userRead; }
    public void setUserRead(PolicySpec userRead) { this.userRead = userRead; }
    public PolicySpec getUserProductSearch() { return userProductSearch; }
    public void setUserProductSearch(PolicySpec userProductSearch) { this.userProductSearch = userProductSearch; }
    public PolicySpec getUserProductWrite() { return userProductWrite; }
    public void setUserProductWrite(PolicySpec userProductWrite) { this.userProductWrite = userProductWrite; }
    public PolicySpec getUserSaleWrite() { return userSaleWrite; }
    public void setUserSaleWrite(PolicySpec userSaleWrite) { this.userSaleWrite = userSaleWrite; }
    public PolicySpec getUserCheckout() { return userCheckout; }
    public void setUserCheckout(PolicySpec userCheckout) { this.userCheckout = userCheckout; }
    public PolicySpec getUserPaymentConfirm() { return userPaymentConfirm; }
    public void setUserPaymentConfirm(PolicySpec userPaymentConfirm) { this.userPaymentConfirm = userPaymentConfirm; }
    public PolicySpec getUserPassword() { return userPassword; }
    public void setUserPassword(PolicySpec userPassword) { this.userPassword = userPassword; }
    public PolicySpec getUserPaymentSettings() { return userPaymentSettings; }
    public void setUserPaymentSettings(PolicySpec userPaymentSettings) { this.userPaymentSettings = userPaymentSettings; }
    public PolicySpec getUserDemoPreference() { return userDemoPreference; }
    public void setUserDemoPreference(PolicySpec userDemoPreference) { this.userDemoPreference = userDemoPreference; }

    public static class PolicySpec {
        @Positive private long capacity;
        @Positive private long refillTokens;
        @Positive private long refillPeriodSeconds;

        public PolicySpec() {}

        public PolicySpec(long capacity, long refillTokens, long refillPeriodSeconds) {
            this.capacity = capacity;
            this.refillTokens = refillTokens;
            this.refillPeriodSeconds = refillPeriodSeconds;
        }

        public long getCapacity() { return capacity; }
        public void setCapacity(long capacity) { this.capacity = capacity; }
        public long getRefillTokens() { return refillTokens; }
        public void setRefillTokens(long refillTokens) { this.refillTokens = refillTokens; }
        public long getRefillPeriodSeconds() { return refillPeriodSeconds; }
        public void setRefillPeriodSeconds(long refillPeriodSeconds) { this.refillPeriodSeconds = refillPeriodSeconds; }

        public Duration refillPeriod() {
            return Duration.ofSeconds(Math.max(1, refillPeriodSeconds));
        }
    }

    public static class CacheConfig {
        @Positive private long generalMaxSize = 10_000;
        @Min(1) private long generalExpireMinutes = 60;
        @Positive private long authMaxSize = 10_000;
        @Min(1) private long authExpireMinutes = 120;

        public long getGeneralMaxSize() { return generalMaxSize; }
        public void setGeneralMaxSize(long generalMaxSize) { this.generalMaxSize = generalMaxSize; }
        public long getGeneralExpireMinutes() { return generalExpireMinutes; }
        public void setGeneralExpireMinutes(long generalExpireMinutes) { this.generalExpireMinutes = generalExpireMinutes; }
        public long getAuthMaxSize() { return authMaxSize; }
        public void setAuthMaxSize(long authMaxSize) { this.authMaxSize = authMaxSize; }
        public long getAuthExpireMinutes() { return authExpireMinutes; }
        public void setAuthExpireMinutes(long authExpireMinutes) { this.authExpireMinutes = authExpireMinutes; }
    }

    public static class TrustedProxyConfig {
        /**
         * Number of trusted reverse-proxy hops appending to X-Forwarded-For from the right.
         * Render sits behind 1 trusted edge proxy hop. Set to 0 to always use remoteAddr.
         */
        @Min(0) private int forwardedHops = 1;

        public int getForwardedHops() { return forwardedHops; }
        public void setForwardedHops(int forwardedHops) { this.forwardedHops = forwardedHops; }
    }

    public static class AuthThrottleConfig {
        @Positive private int maxFailedAttempts = 5;
        @Positive private int windowMinutes = 5;
        @Positive private int lockoutMinutes = 5;
        @Positive private long maxCacheSize = 10_000;

        public int getMaxFailedAttempts() { return maxFailedAttempts; }
        public void setMaxFailedAttempts(int maxFailedAttempts) { this.maxFailedAttempts = maxFailedAttempts; }
        public int getWindowMinutes() { return windowMinutes; }
        public void setWindowMinutes(int windowMinutes) { this.windowMinutes = windowMinutes; }
        public int getLockoutMinutes() { return lockoutMinutes; }
        public void setLockoutMinutes(int lockoutMinutes) { this.lockoutMinutes = lockoutMinutes; }
        public long getMaxCacheSize() { return maxCacheSize; }
        public void setMaxCacheSize(long maxCacheSize) { this.maxCacheSize = maxCacheSize; }
    }

    public static class EmailSafetyConfig {
        private boolean enabled = true;
        @Positive private long globalCapacity = 15;
        @Positive private long globalRefillTokens = 60;
        @Positive private long globalRefillPeriodSeconds = 3600;

        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public long getGlobalCapacity() { return globalCapacity; }
        public void setGlobalCapacity(long globalCapacity) { this.globalCapacity = globalCapacity; }
        public long getGlobalRefillTokens() { return globalRefillTokens; }
        public void setGlobalRefillTokens(long globalRefillTokens) { this.globalRefillTokens = globalRefillTokens; }
        public long getGlobalRefillPeriodSeconds() { return globalRefillPeriodSeconds; }
        public void setGlobalRefillPeriodSeconds(long globalRefillPeriodSeconds) { this.globalRefillPeriodSeconds = globalRefillPeriodSeconds; }
    }
}
