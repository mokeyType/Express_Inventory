package com.example.practice.ratelimit;

import com.example.practice.Entity.User;
import com.example.practice.security.AuthRateLimitFilter;
import com.example.practice.security.UserRateLimitFilter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RateLimitFilterIntegrationTest {

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private User makeUser(int id) {
        User u = new User();
        ReflectionTestUtils.setField(u, "id", id);
        u.setEmail("u" + id + "@example.com");
        u.setName("User " + id);
        u.setRole(User.Role.USER);
        u.setAuthProvider(User.AuthProvider.LOCAL);
        return u;
    }

    @Test
    void authFilterBlocksSpoofedForwardedForAndSetsRetryAfter() throws Exception {
        RateLimitProperties props = new RateLimitProperties();
        props.setIpLogin(new RateLimitProperties.PolicySpec(1, 1, 60));
        CaffeineBucketStore store = new CaffeineBucketStore(props.getCache());
        RateLimitService service = new RateLimitService(props, store);
        ClientIpResolver ipResolver = new ClientIpResolver(1);
        RateLimitPolicyResolver policyResolver = new RateLimitPolicyResolver();

        AuthRateLimitFilter filter = new AuthRateLimitFilter(service, ipResolver, policyResolver);

        MockHttpServletRequest req1 = new MockHttpServletRequest("POST", "/auth/login");
        req1.setRemoteAddr("10.0.0.1");
        req1.addHeader("X-Forwarded-For", "1.1.1.1, 203.0.113.5");
        MockHttpServletResponse res1 = new MockHttpServletResponse();
        filter.doFilter(req1, res1, new MockFilterChain());
        assertEquals(200, res1.getStatus());

        // Spoof leftmost IP -> still resolves to 203.0.113.5 -> blocked with 429!
        MockHttpServletRequest req2 = new MockHttpServletRequest("POST", "/auth/login");
        req2.setRemoteAddr("10.0.0.1");
        req2.addHeader("X-Forwarded-For", "9.9.9.9, 203.0.113.5");
        MockHttpServletResponse res2 = new MockHttpServletResponse();
        MockFilterChain blockedChain = new MockFilterChain();
        filter.doFilter(req2, res2, blockedChain);

        assertEquals(429, res2.getStatus());
        assertNotNull(res2.getHeader("Retry-After"));
        assertTrue(res2.getContentAsString().contains("RATE_LIMIT_EXCEEDED"));
        assertEquals(null, blockedChain.getRequest()); // Downstream controller never invoked
    }

    @Test
    void userFilterEnforcesCategoryPolicyIndependentlyPerUserAndIgnoresResourceIds() throws Exception {
        RateLimitProperties props = new RateLimitProperties();
        props.setUserGeneral(new RateLimitProperties.PolicySpec(10, 10, 60));
        props.setUserPaymentConfirm(new RateLimitProperties.PolicySpec(1, 1, 60));
        CaffeineBucketStore store = new CaffeineBucketStore(props.getCache());
        RateLimitService service = new RateLimitService(props, store);
        RateLimitPolicyResolver policyResolver = new RateLimitPolicyResolver();

        UserRateLimitFilter filter = new UserRateLimitFilter(service, policyResolver);

        // User 1 confirms sale #1 -> allowed
        User u1 = makeUser(1);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(u1, null, u1.getAuthorities()));

        MockHttpServletResponse r1 = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("POST", "/sales/1/confirm"), r1, new MockFilterChain());
        assertEquals(200, r1.getStatus());

        // Changing sale ID to #999 still shares USER_PAYMENT_CONFIRM bucket -> 429!
        MockHttpServletResponse r2 = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("POST", "/sales/999/confirm"), r2, new MockFilterChain());
        assertEquals(429, r2.getStatus());

        // User 1 can still access other categories (e.g., GET /product/all/paginated)
        MockHttpServletResponse r3 = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("GET", "/product/all/paginated"), r3, new MockFilterChain());
        assertEquals(200, r3.getStatus());

        // User 2 has an independent USER_PAYMENT_CONFIRM bucket -> allowed!
        User u2 = makeUser(2);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(u2, null, u2.getAuthorities()));
        MockHttpServletResponse r4 = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("POST", "/sales/1/confirm"), r4, new MockFilterChain());
        assertEquals(200, r4.getStatus());
    }

    @Test
    void excludedEndpointsBypassFilters() throws Exception {
        RateLimitProperties props = new RateLimitProperties();
        CaffeineBucketStore store = new CaffeineBucketStore(props.getCache());
        RateLimitService service = new RateLimitService(props, store);
        RateLimitPolicyResolver policyResolver = new RateLimitPolicyResolver();
        assertTrue(policyResolver.isExcluded(new MockHttpServletRequest("GET", "/Health-check")));
        assertTrue(policyResolver.isExcluded(new MockHttpServletRequest("OPTIONS", "/product/add")));
        assertTrue(policyResolver.isExcluded(new MockHttpServletRequest("GET", "/swagger-ui/index.html")));
        assertEquals(0, service.getCacheSize(false));
    }
}
