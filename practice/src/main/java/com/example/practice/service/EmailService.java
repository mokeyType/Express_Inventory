package com.example.practice.service;

import com.example.practice.Entity.VerificationPurpose;

public interface EmailService {

    void sendWelcomeEmail(String toEmail, String name);

    void sendVerificationCode(String recipient, String code, VerificationPurpose purpose);
}
