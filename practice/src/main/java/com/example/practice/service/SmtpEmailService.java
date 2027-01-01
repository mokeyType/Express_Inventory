package com.example.practice.service;

import com.example.practice.Entity.VerificationPurpose;
import com.example.practice.exception.EmailDeliveryException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

/**
 * Default SMTP implementation backed by Spring Boot Mail (multipart HTML + plain text).
 * Switch to HTTPS via app.mail.provider=resend if SMTP ports are restricted by hosting.
 */
@Service
@ConditionalOnProperty(name = "app.mail.provider", havingValue = "smtp", matchIfMissing = true)
public class SmtpEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailService.class);

    @Autowired(required = false)
    private JavaMailSender mailSender;

    private final String fromEmail;

    public SmtpEmailService(
            @Value("${app.mail.from:${spring.mail.username:}}") String fromEmail) {
        this.fromEmail = fromEmail;
    }

    @Override
    public void sendWelcomeEmail(String toEmail, String name) {
        if (mailSender == null || fromEmail == null || fromEmail.isBlank()) {
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("Welcome to ExpressInventory");
        message.setText("Hello " + name + ", your account was created successfully.");
        mailSender.send(message);
    }

    @Override
    public void sendVerificationCode(String recipient, String code, VerificationPurpose purpose) {
        if (mailSender == null || fromEmail == null || fromEmail.isBlank()) {
            throw new EmailDeliveryException("Email service is not configured.");
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromEmail);
            helper.setTo(recipient);
            helper.setSubject(VerificationEmailTemplates.subject(purpose));
            helper.setText(
                    VerificationEmailTemplates.plainText(code, purpose),
                    VerificationEmailTemplates.html(code, purpose)
            );
            mailSender.send(mimeMessage);
            log.info("Verification email dispatched via SMTP for purpose={}", purpose);
        } catch (Exception ex) {
            log.error("SMTP verification email delivery failed for purpose={}: {}", purpose, ex.getMessage());
            throw new EmailDeliveryException("Unable to send verification email right now. Please try again later.", ex);
        }
    }
}
