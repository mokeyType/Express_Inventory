package com.example.practice.service;

import com.example.practice.Entity.VerificationPurpose;

/**
 * Branded HTML and plain-text email templates for ExpressInventory verification codes.
 */
public final class VerificationEmailTemplates {

    private VerificationEmailTemplates() {}

    public static String subject(VerificationPurpose purpose) {
        return switch (purpose) {
            case SET_PASSWORD, CHANGE_PASSWORD -> "Verify your ExpressInventory account";
            case REGISTER_EMAIL -> "Verify your email for ExpressInventory";
        };
    }

    public static String plainText(String code, VerificationPurpose purpose) {
        String actionText = switch (purpose) {
            case SET_PASSWORD -> "Use this code to create a password for your ExpressInventory account.";
            case CHANGE_PASSWORD -> "Use this code to update the password for your ExpressInventory account.";
            case REGISTER_EMAIL -> "Use this code to verify your email address and finish creating your ExpressInventory account.";
        };
        return "Your verification code is:\n\n"
                + code + "\n\n"
                + actionText + "\n\n"
                + "This code expires in 5 minutes.\n\n"
                + "If you did not request this verification, you can ignore this email. "
                + "Do not share this code with anyone.";
    }

    public static String html(String code, VerificationPurpose purpose) {
        String actionText = switch (purpose) {
            case SET_PASSWORD -> "Use this code to create a password for your ExpressInventory account.";
            case CHANGE_PASSWORD -> "Use this code to update the password for your ExpressInventory account.";
            case REGISTER_EMAIL -> "Use this code to verify your email address and finish creating your ExpressInventory account.";
        };
        return """
                <!DOCTYPE html>
                <html lang="en">
                <body style="margin:0;padding:24px;background-color:#f7f8fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#182230;">
                  <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:32px;">
                    <div style="font-size:16px;font-weight:600;color:#176b4d;margin-bottom:20px;">ExpressInventory</div>
                    <h1 style="font-size:20px;font-weight:600;margin:0 0 12px;color:#182230;">Verify your account</h1>
                    <p style="font-size:14px;line-height:1.6;margin:0 0 16px;color:#475569;">Your verification code is:</p>
                    <div style="background:#e8f3ed;border:1px solid #bbf7d0;border-radius:6px;padding:16px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#176b4d;font-variant-numeric:tabular-nums;margin-bottom:20px;">
                      %s
                    </div>
                    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;color:#182230;">%s</p>
                    <p style="font-size:13px;line-height:1.5;margin:0 0 20px;color:#64748b;">This code expires in <strong>5 minutes</strong>.</p>
                    <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
                    <p style="font-size:12px;line-height:1.5;margin:0;color:#64748b;">If you did not request this verification, you can safely ignore this email. Do not share this code with anyone.</p>
                  </div>
                </body>
                </html>
                """.formatted(code, actionText);
    }
}
