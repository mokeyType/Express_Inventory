package com.example.practice.dto;

public class OtpVerifyResponse {

    private final boolean verified;
    private final String verificationToken;
    private final int expiresIn;

    public OtpVerifyResponse(boolean verified, String verificationToken, int expiresIn) {
        this.verified = verified;
        this.verificationToken = verificationToken;
        this.expiresIn = expiresIn;
    }

    public boolean isVerified() { return verified; }
    public String getVerificationToken() { return verificationToken; }
    public int getExpiresIn() { return expiresIn; }
}
