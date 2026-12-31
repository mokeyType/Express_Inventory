package com.example.practice.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Generates RFC-safe UPI deep-link URIs for client-side QR rendering.
 * Never persists QR images in the database.
 */
public final class UpiUriBuilder {

    private UpiUriBuilder() {}

    public static String buildSaleReference(int saleId) {
        return "EI" + saleId;
    }

    public static String buildUpiUri(
            String upiId,
            String payeeName,
            BigDecimal amount,
            int saleId
    ) {
        if (upiId == null || upiId.isBlank()) {
            throw new IllegalArgumentException("UPI ID must not be blank");
        }
        if (payeeName == null || payeeName.isBlank()) {
            throw new IllegalArgumentException("Payee name must not be blank");
        }
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }

        String formattedAmount = amount.setScale(2, RoundingMode.HALF_UP).toPlainString();
        String reference = buildSaleReference(saleId);
        String note = "ExpressInventory Sale " + reference;

        return "upi://pay?pa=" + encode(upiId.trim())
                + "&pn=" + encode(payeeName.trim())
                + "&am=" + encode(formattedAmount)
                + "&cu=INR"
                + "&tr=" + encode(reference)
                + "&tn=" + encode(note);
    }

    private static String encode(String value) {
        // URLEncoder uses '+' for spaces; UPI QR apps expect '%20'.
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
