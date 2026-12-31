package com.example.practice.util;

import com.example.practice.Entity.PaymentMethod;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;

/**
 * Computes a deterministic SHA-256 hash of a canonicalized sale initiation request
 * so reused Idempotency-Key values with altered payloads return 409 Conflict.
 */
public final class RequestHashUtil {

    private RequestHashUtil() {}

    public static String hashInitiateRequest(
            PaymentMethod paymentMethod,
            Map<Integer, Long> sortedQuantitiesByProductId
    ) {
        StringBuilder canonical = new StringBuilder();
        canonical.append("method=").append(paymentMethod != null ? paymentMethod.name() : "NULL");
        canonical.append(";items=");

        sortedQuantitiesByProductId.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .forEach(entry -> canonical
                        .append(entry.getKey())
                        .append(':')
                        .append(entry.getValue())
                        .append(','));

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(canonical.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}
