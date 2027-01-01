package com.example.practice.dto;

public class SecurityStatusResponse {

    private final boolean hasPassword;
    private final boolean googleConnected;
    private final boolean recentGoogleAuth;

    public SecurityStatusResponse(
            boolean hasPassword,
            boolean googleConnected,
            boolean recentGoogleAuth
    ) {
        this.hasPassword = hasPassword;
        this.googleConnected = googleConnected;
        this.recentGoogleAuth = recentGoogleAuth;
    }

    public boolean isHasPassword() { return hasPassword; }
    public boolean isGoogleConnected() { return googleConnected; }
    public boolean isRecentGoogleAuth() { return recentGoogleAuth; }
}
