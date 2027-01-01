package com.example.practice.security;

import com.example.practice.Entity.User;
import com.example.practice.Repo.UserRepo;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.time.LocalDateTime;

@Component
public class OAuthSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private static final Logger log = LoggerFactory.getLogger(OAuthSuccessHandler.class);

    @Autowired
    private JWTService jwtService;

    @Autowired
    private UserRepo userRepository;

    @Autowired
    private JwtCookieService jwtCookieService;

    @Value("${app.oauth.success-redirect:https://express-inventory.vercel.app/}")
    private String successRedirect;

    @Value("${app.security.cookies.secure:false}")
    private boolean secureCookies;

    @Value("${app.security.cookies.same-site:Lax}")
    private String sameSite;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication)
            throws IOException {

        OAuth2User oauthUser = (OAuth2User) authentication.getPrincipal();
        String rawEmail = oauthUser.getAttribute("email");
        String rawSub = oauthUser.getAttribute("sub");
        String name = oauthUser.getAttribute("name");

        if (rawEmail == null || rawEmail.trim().isEmpty()) {
            log.warn("OAuth callback missing email attribute");
            clearOAuthCookie(response);
            writeJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error",
                    "Google account email could not be verified.");
            return;
        }

        String email = rawEmail.trim().toLowerCase();
        String googleSub = (rawSub == null || rawSub.trim().isEmpty()) ? null : rawSub.trim();

        // Lookup by stable Google `sub` identifier first, then fall back to email for legacy records.
        User user = googleSub != null ? userRepository.findByGoogleId(googleSub).orElse(null) : null;
        if (user == null) {
            user = userRepository.findByEmail(email).orElse(null);
        }

        if (user == null) {
            log.info("New OAuth user registering: {}", email);
            User newUser = new User();
            newUser.setEmail(email);
            newUser.setName(name != null && !name.trim().isEmpty() ? name.trim() : email);
            newUser.setPassword(null);
            newUser.setRole(User.Role.USER);
            newUser.setAuthProvider(User.AuthProvider.GOOGLE);
            newUser.setGoogleId(googleSub);
            newUser.setTokenVersion(0);
            newUser.setLastGoogleAuthAt(LocalDateTime.now());
            newUser.setShowDemoOnLogin(true);

            try {
                user = userRepository.saveAndFlush(newUser);
                log.info("OAuth user registered: {}", email);
            } catch (DataIntegrityViolationException ex) {
                log.info("Concurrent OAuth user creation detected for {}, re-reading", email);
                user = (googleSub != null ? userRepository.findByGoogleId(googleSub) : java.util.Optional.<User>empty())
                        .or(() -> userRepository.findByEmail(email))
                        .orElseThrow(() -> ex);
            }
        }

        // Prevent automatic linking of an existing LOCAL account based solely on matching email.
        if (user.getAuthProvider() == User.AuthProvider.LOCAL && !user.hasGoogleLinked()) {
            log.warn("LOCAL user tried OAuth without linked Google identity: {}", email);
            clearOAuthCookie(response);
            writeJsonResponse(response, HttpServletResponse.SC_FORBIDDEN, "error",
                    "This email is registered with email and password. Please log in using your email and password.");
            return;
        }

        // Reject if a different Google subject identifier tries to sign in to the same record.
        if (googleSub != null && user.hasGoogleLinked() && !googleSub.equals(user.getGoogleId())) {
            log.warn("Mismatched Google subject identifier for account {}", user.getId());
            clearOAuthCookie(response);
            writeJsonResponse(response, HttpServletResponse.SC_FORBIDDEN, "error",
                    "This Google account does not match the linked identity.");
            return;
        }

        // Backfill Google `sub` on legacy GOOGLE accounts during verified Google login and record recency.
        boolean dirty = false;
        if (googleSub != null && !user.hasGoogleLinked() && user.getAuthProvider() == User.AuthProvider.GOOGLE) {
            user.setGoogleId(googleSub);
            dirty = true;
        }
        user.setLastGoogleAuthAt(LocalDateTime.now());
        if (dirty || user.getLastGoogleAuthAt() != null) {
            user = userRepository.saveAndFlush(user);
        }

        String token = jwtService.generateToken(user);
        jwtCookieService.addJwtCookie(response, token);
        clearOAuthCookie(response);
        clearAuthenticationAttributes(request);

        log.info("OAuth login complete for user {}", user.getId());
        String redirectUrl = UriComponentsBuilder.fromUriString(successRedirect)
                .replaceQueryParam("login", "1")
                .build()
                .toUriString();
        response.sendRedirect(redirectUrl);
    }

    private void clearOAuthCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie
                .from(HttpCookieOAuth2AuthorizationRequestRepository.OAUTH2_COOKIE_NAME, "")
                .path("/")
                .httpOnly(true)
                .secure(secureCookies)
                .sameSite(sameSite)
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void writeJsonResponse(HttpServletResponse response,
                                   int status,
                                   String key,
                                   String value) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"" + key + "\": \"" + value + "\"}");
        response.getWriter().flush();
    }
}
