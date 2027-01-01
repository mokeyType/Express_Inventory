package com.example.practice.service;

import com.example.practice.Entity.VerificationPurpose;
import com.example.practice.exception.EmailDeliveryException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * HTTPS-based transactional email adapter using Resend API (recommended on hosts like Render
 * where outbound SMTP ports may be restricted). Zero extra Maven dependencies required.
 */
@Service
@ConditionalOnProperty(name = "app.mail.provider", havingValue = "resend")
public class ResendEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailService.class);
    private static final URI RESEND_ENDPOINT = URI.create("https://api.resend.com/emails");

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final String apiKey;
    private final String fromEmail;

    public ResendEmailService(
            @Value("${app.mail.resend.api-key:}") String apiKey,
            @Value("${app.mail.from:}") String fromEmail
    ) {
        this.apiKey = apiKey;
        this.fromEmail = fromEmail;
    }

    @Override
    public void sendWelcomeEmail(String toEmail, String name) {
        if (apiKey == null || apiKey.isBlank() || fromEmail == null || fromEmail.isBlank()) {
            return;
        }
        try {
            sendPayload(Map.of(
                    "from", fromEmail,
                    "to", List.of(toEmail),
                    "subject", "Welcome to ExpressInventory",
                    "text", "Hello " + name + ", your account was created successfully."
            ));
        } catch (Exception ex) {
            log.warn("Resend welcome email failed: {}", ex.getMessage());
        }
    }

    @Override
    public void sendVerificationCode(String recipient, String code, VerificationPurpose purpose) {
        if (apiKey == null || apiKey.isBlank() || fromEmail == null || fromEmail.isBlank()) {
            throw new EmailDeliveryException("Transactional email API is not configured.");
        }
        try {
            sendPayload(Map.of(
                    "from", fromEmail,
                    "to", List.of(recipient),
                    "subject", VerificationEmailTemplates.subject(purpose),
                    "text", VerificationEmailTemplates.plainText(code, purpose),
                    "html", VerificationEmailTemplates.html(code, purpose)
            ));
            log.info("Verification email dispatched via Resend HTTPS API for purpose={}", purpose);
        } catch (Exception ex) {
            log.error("Resend verification email delivery failed for purpose={}: {}", purpose, ex.getMessage());
            throw new EmailDeliveryException("Unable to send verification email right now. Please try again later.", ex);
        }
    }

    private void sendPayload(Map<String, Object> body) throws Exception {
        String json = objectMapper.writeValueAsString(body);
        HttpRequest request = HttpRequest.newBuilder(RESEND_ENDPOINT)
                .timeout(Duration.ofSeconds(10))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Email provider returned HTTP " + response.statusCode());
        }
    }
}
