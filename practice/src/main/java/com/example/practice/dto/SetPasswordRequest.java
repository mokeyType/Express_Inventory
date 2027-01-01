package com.example.practice.dto;

import jakarta.validation.constraints.NotBlank;

public class SetPasswordRequest {

    @NotBlank(message = "New password must not be blank")
    private String newPassword;

    @NotBlank(message = "Password confirmation must not be blank")
    private String confirmPassword;

    public String getNewPassword() { return newPassword; }
    public void setNewPassword(String newPassword) { this.newPassword = newPassword; }

    public String getConfirmPassword() { return confirmPassword; }
    public void setConfirmPassword(String confirmPassword) { this.confirmPassword = confirmPassword; }
}
