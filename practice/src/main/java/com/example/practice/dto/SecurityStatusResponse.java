package com.example.practice.dto;

public class SecurityStatusResponse {

    private final boolean hasPassword;
    private final boolean googleConnected;

    public SecurityStatusResponse(boolean hasPassword, boolean googleConnected) {
        this.hasPassword = hasPassword;
        this.googleConnected = googleConnected;
    }

    public boolean isHasPassword() { return hasPassword; }
    public boolean isGoogleConnected() { return googleConnected; }
}
