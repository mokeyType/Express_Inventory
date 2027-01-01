package com.example.practice.dto;

import jakarta.validation.constraints.NotNull;

public class DemoPreferenceRequest {

    @NotNull(message = "showDemoOnLogin is required")
    private Boolean showDemoOnLogin;

    public Boolean getShowDemoOnLogin() { return showDemoOnLogin; }
    public void setShowDemoOnLogin(Boolean showDemoOnLogin) { this.showDemoOnLogin = showDemoOnLogin; }
}
