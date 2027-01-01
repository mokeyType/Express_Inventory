package com.example.practice.dto;

public class OtpSendResponse {

    private final String message;
    private final String challengeId;
    private final String maskedEmail;
    private final int expiresIn;
    private final int resendAfter;

    public OtpSendResponse(
            String message,
            String challengeId,
            String maskedEmail,
            int expiresIn,
            int resendAfter
    ) {
        this.message = message;
        this.challengeId = challengeId;
        this.maskedEmail = maskedEmail;
        this.expiresIn = expiresIn;
        this.resendAfter = resendAfter;
    }

    public String getMessage() { return message; }
    public String getChallengeId() { return challengeId; }
    public String getMaskedEmail() { return maskedEmail; }
    public int getExpiresIn() { return expiresIn; }
    public int getResendAfter() { return resendAfter; }
}
