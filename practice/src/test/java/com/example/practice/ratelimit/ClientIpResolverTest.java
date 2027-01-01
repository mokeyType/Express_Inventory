package com.example.practice.ratelimit;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ClientIpResolverTest {

    @Test
    void usesRightmostEntryWhenSingleTrustedProxyHop() {
        ClientIpResolver resolver = new ClientIpResolver(1);
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.0.1");
        // Attacker injects fake IPs on the left; Render appends real IP on the right
        req.addHeader("X-Forwarded-For", "1.1.1.1, 2.2.2.2, 203.0.113.42");

        assertEquals("203.0.113.42", resolver.resolve(req));
    }

    @Test
    void fallsBackToRemoteAddrWhenDisabledOrMalformed() {
        ClientIpResolver disabled = new ClientIpResolver(0);
        MockHttpServletRequest req1 = new MockHttpServletRequest();
        req1.setRemoteAddr("198.51.100.7");
        req1.addHeader("X-Forwarded-For", "203.0.113.99");
        assertEquals("198.51.100.7", disabled.resolve(req1));

        ClientIpResolver enabled = new ClientIpResolver(1);
        MockHttpServletRequest req2 = new MockHttpServletRequest();
        req2.setRemoteAddr("198.51.100.8");
        req2.addHeader("X-Forwarded-For", "not-an-ip-address");
        assertEquals("198.51.100.8", enabled.resolve(req2));
    }

    @Test
    void normalizesIpv6LiteralsAndStripsBracketsOrPorts() {
        assertEquals("2001:db8:0:0:0:0:0:1", ClientIpResolver.normalizeIp("[2001:db8::1]:8443"));
        assertEquals("203.0.113.5", ClientIpResolver.normalizeIp("203.0.113.5:12345"));
    }
}
