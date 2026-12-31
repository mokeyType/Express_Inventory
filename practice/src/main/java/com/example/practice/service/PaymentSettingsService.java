package com.example.practice.service;

import com.example.practice.Entity.PaymentSettings;
import com.example.practice.Entity.User;
import com.example.practice.Repo.PaymentSettingsRepo;
import com.example.practice.dto.PaymentSettingsRequest;
import com.example.practice.dto.PaymentSettingsResponse;
import com.example.practice.exception.BadRequestException;
import com.example.practice.security.AuthUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class PaymentSettingsService {

    // Basic structural UPI VPA format check (does NOT verify bank account existence or ownership).
    private static final Pattern UPI_ID_PATTERN = Pattern.compile("^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,64}$");

    @Autowired
    private PaymentSettingsRepo paymentSettingsRepo;

    @Autowired
    private AuthUtil authUtil;

    @Transactional(readOnly = true)
    public PaymentSettingsResponse getSettings() {
        User owner = authUtil.getCurrentUser();
        return paymentSettingsRepo.findByOwner(owner)
                .map(this::toResponse)
                .orElseGet(() -> new PaymentSettingsResponse(null, null, false, false, null));
    }

    @Transactional(timeout = 15)
    public PaymentSettingsResponse updateSettings(PaymentSettingsRequest request) {
        User owner = authUtil.getCurrentUser();

        String normalizedUpiId = trimToNull(request.getUpiId());
        String normalizedPayeeName = trimToNull(request.getPayeeName());
        boolean enableUpi = Boolean.TRUE.equals(request.getUpiEnabled());

        if (normalizedUpiId != null) {
            if (!UPI_ID_PATTERN.matcher(normalizedUpiId).matches()) {
                throw new BadRequestException(
                        "Invalid UPI ID format. Example: shopname@okicici");
            }
            normalizedUpiId = normalizedUpiId.toLowerCase();
        }

        if (enableUpi) {
            if (normalizedUpiId == null) {
                throw new BadRequestException("A valid UPI ID is required before enabling UPI payments.");
            }
            if (normalizedPayeeName == null) {
                throw new BadRequestException("Payee or business name is required before enabling UPI payments.");
            }
        }

        if (normalizedPayeeName != null && normalizedPayeeName.length() > 120) {
            throw new BadRequestException("Payee name must be at most 120 characters.");
        }

        PaymentSettings settings = paymentSettingsRepo.findByOwner(owner)
                .orElseGet(() -> {
                    PaymentSettings created = new PaymentSettings();
                    created.setOwner(owner);
                    return created;
                });

        settings.setUpiId(normalizedUpiId);
        settings.setPayeeName(normalizedPayeeName);
        settings.setUpiEnabled(enableUpi);

        PaymentSettings saved = paymentSettingsRepo.saveAndFlush(settings);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public PaymentSettings requireEnabledUpiSettings(User owner) {
        Optional<PaymentSettings> optional = paymentSettingsRepo.findByOwner(owner);
        if (optional.isEmpty() || !Boolean.TRUE.equals(optional.get().getUpiEnabled())) {
            throw new BadRequestException(
                    "UPI payments are not enabled. Configure your UPI ID in Settings or choose Cash.");
        }
        PaymentSettings settings = optional.get();
        if (settings.getUpiId() == null || settings.getUpiId().isBlank()
                || settings.getPayeeName() == null || settings.getPayeeName().isBlank()) {
            throw new BadRequestException(
                    "UPI configuration is incomplete. Update your UPI ID and payee name in Settings.");
        }
        return settings;
    }

    private PaymentSettingsResponse toResponse(PaymentSettings settings) {
        boolean configured = settings.getUpiId() != null
                && !settings.getUpiId().isBlank()
                && settings.getPayeeName() != null
                && !settings.getPayeeName().isBlank();
        return new PaymentSettingsResponse(
                settings.getUpiId(),
                settings.getPayeeName(),
                Boolean.TRUE.equals(settings.getUpiEnabled()) && configured,
                configured,
                settings.getUpdatedAt()
        );
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
