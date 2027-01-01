package com.example.practice.Controller;

import com.example.practice.dto.DemoPreferenceRequest;
import com.example.practice.dto.DemoPreferenceResponse;
import com.example.practice.security.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/preferences")
@Tag(name = "User Preferences", description = "Authenticated user preferences")
public class UserPreferencesController {

    private final UserService userService;

    public UserPreferencesController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Update whether the guided product demo invitation is shown on login")
    @PatchMapping("/demo")
    public ResponseEntity<DemoPreferenceResponse> updateDemoPreference(
            @Valid @RequestBody DemoPreferenceRequest request) {
        return ResponseEntity.ok(userService.updateDemoPreference(request));
    }
}
