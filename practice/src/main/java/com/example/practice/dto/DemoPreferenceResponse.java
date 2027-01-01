package com.example.practice.dto;

public class DemoPreferenceResponse {

    private final boolean showDemoOnLogin;

    public DemoPreferenceResponse(boolean showDemoOnLogin) {
        this.showDemoOnLogin = showDemoOnLogin;
    }

    public boolean isShowDemoOnLogin() { return showDemoOnLogin; }
}
