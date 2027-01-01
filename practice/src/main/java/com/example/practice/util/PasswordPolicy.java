package com.example.practice.util;

import com.example.practice.exception.BadRequestException;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;

/**
 * Shared password policy for password creation and updates:
 * - Minimum 15 characters (supports passphrases with spaces and special chars)
 * - Maximum 72 UTF-8 bytes (BCrypt hard limit; never silently truncated)
 * - Rejects well-known common/compromised passwords
 */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 15;
    public static final int MAX_UTF8_BYTES = 72;

    private static final Set<String> COMMON_PASSWORDS = Set.of(
            "password1234567",
            "password12345678",
            "123456789012345",
            "1234567890123456",
            "qwertyuiopasdfg",
            "qwertyuiopasdfgh",
            "letmein12345678",
            "welcome12345678",
            "iloveyou1234567",
            "expressinventory",
            "admin1234567890",
            "changeme1234567",
            "aaaaaaaaaaaaaaa",
            "000000000000000"
    );

    private PasswordPolicy() {}

    public static void validateNewPassword(String password, String confirmPassword) {
        if (password == null || password.isEmpty()) {
            throw new BadRequestException("New password must not be blank.");
        }
        if (password.length() < MIN_LENGTH) {
            throw new BadRequestException(
                    "Password must be at least " + MIN_LENGTH + " characters long.");
        }
        int utf8Bytes = password.getBytes(StandardCharsets.UTF_8).length;
        if (utf8Bytes > MAX_UTF8_BYTES) {
            throw new BadRequestException(
                    "Password must not exceed " + MAX_UTF8_BYTES + " bytes.");
        }
        if (password.trim().isEmpty()) {
            throw new BadRequestException("Password cannot consist only of spaces.");
        }
        if (isCommonPassword(password)) {
            throw new BadRequestException(
                    "This password is too common. Please choose a more unique passphrase.");
        }
        if (confirmPassword == null || !password.equals(confirmPassword)) {
            throw new BadRequestException("New password and confirmation do not match.");
        }
    }

    private static boolean isCommonPassword(String password) {
        String normalized = password.trim().toLowerCase(Locale.ROOT);
        if (COMMON_PASSWORDS.contains(normalized)) {
            return true;
        }
        // Reject single repeated character passwords (e.g. "xxxxxxxxxxxxxxx")
        if (normalized.length() >= MIN_LENGTH) {
            char first = normalized.charAt(0);
            boolean allSame = true;
            for (int i = 1; i < normalized.length(); i++) {
                if (normalized.charAt(i) != first) {
                    allSame = false;
                    break;
                }
            }
            return allSame;
        }
        return false;
    }
}
