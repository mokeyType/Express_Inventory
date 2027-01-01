package com.example.practice.Controller;

import com.example.practice.Entity.User;
import com.example.practice.Repo.UserRepo;
import com.example.practice.dto.DemoPreferenceRequest;
import com.example.practice.dto.DemoPreferenceResponse;
import com.example.practice.dto.LoginResponse;
import com.example.practice.exception.GlobalExceptionHandler;
import com.example.practice.security.UserService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.oauth.success-redirect=http://localhost/success",
        "app.oauth.failure-redirect=http://localhost/failure",
        "app.cors.allowed-origins=http://localhost:5173",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "otp.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
})
class DemoPreferenceIntegrationTest {

    @Autowired private UserRepo userRepo;
    @Autowired private UserService userService;
    @Autowired private AuthController authController;

    private User createUser(User.AuthProvider provider) {
        User u = new User();
        u.setName("Demo User");
        u.setEmail("demo-" + UUID.randomUUID() + "@example.com");
        u.setRole(User.Role.USER);
        u.setAuthProvider(provider);
        u.setTokenVersion(0);
        return userRepo.saveAndFlush(u);
    }

    private void authAs(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    @Test
    void defaultDemoPreferenceIsTrueAndPersistsIndependentlyPerUser() {
        User userA = createUser(User.AuthProvider.LOCAL);
        User userB = createUser(User.AuthProvider.GOOGLE);

        assertTrue(userA.isShowDemoOnLogin());
        assertTrue(userB.isShowDemoOnLogin());

        // /auth/me includes showDemoOnLogin
        authAs(userA);
        LoginResponse meBefore = authController.currentUser(
                SecurityContextHolder.getContext().getAuthentication()).getBody();
        assertTrue(meBefore != null && meBefore.isShowDemoOnLogin());

        // Turn OFF for userA only
        DemoPreferenceRequest offReq = new DemoPreferenceRequest();
        offReq.setShowDemoOnLogin(false);
        DemoPreferenceResponse respOff = userService.updateDemoPreference(offReq);
        assertFalse(respOff.isShowDemoOnLogin());

        User reloadedA = userRepo.findById(userA.getId()).orElseThrow();
        User reloadedB = userRepo.findById(userB.getId()).orElseThrow();
        assertFalse(reloadedA.isShowDemoOnLogin());
        assertTrue(reloadedB.isShowDemoOnLogin());

        // /auth/me reflects updated value
        LoginResponse meAfter = authController.currentUser(
                SecurityContextHolder.getContext().getAuthentication()).getBody();
        assertTrue(meAfter != null && !meAfter.isShowDemoOnLogin());

        // Re-enable for userA
        DemoPreferenceRequest onReq = new DemoPreferenceRequest();
        onReq.setShowDemoOnLogin(true);
        assertTrue(userService.updateDemoPreference(onReq).isShowDemoOnLogin());
        assertTrue(userRepo.findById(userA.getId()).orElseThrow().isShowDemoOnLogin());
    }

    @Test
    void controllerValidatesRequestBody() throws Exception {
        UserService mockService = Mockito.mock(UserService.class);
        Mockito.when(mockService.updateDemoPreference(Mockito.any()))
                .thenReturn(new DemoPreferenceResponse(false));

        MockMvc mvc = MockMvcBuilders.standaloneSetup(new UserPreferencesController(mockService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        // Missing required field -> 400
        mvc.perform(patch("/api/users/preferences/demo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("showDemoOnLogin: showDemoOnLogin is required"));

        // Valid payload -> 200
        mvc.perform(patch("/api/users/preferences/demo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"showDemoOnLogin\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.showDemoOnLogin").value(false));

        assertEquals(false, mockService.updateDemoPreference(new DemoPreferenceRequest()).isShowDemoOnLogin());
    }
}
