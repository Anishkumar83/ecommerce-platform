package com.ecommerce.platform.identity.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("JwtTokenProvider Tests")
class JwtTokenProviderTest {

    private JwtTokenProvider jwtTokenProvider;

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider();
        jwtTokenProvider.setSecretKey("test_secret_key_that_is_at_least_32_characters_long_for_security_123");
        jwtTokenProvider.setAccessTokenExpirationSeconds(60);
        jwtTokenProvider.init();
    }

    @Test
    @DisplayName("Should generate valid JWT token with claims and extract them properly")
    void testGenerateAndParseToken() {
        String username = "johndoe";
        String userRef = "USR001";
        List<String> roles = List.of("PLATFORM_ADMIN", "SUPPORT");
        List<String> permissions = List.of("USER_READ", "USER_CREATE");

        String token = jwtTokenProvider.generateAccessToken(username, userRef, roles, permissions);

        assertNotNull(token);
        assertTrue(jwtTokenProvider.validateToken(token));
        assertEquals(username, jwtTokenProvider.getUsernameFromToken(token));
        assertEquals(userRef, jwtTokenProvider.getUserReferenceIdFromToken(token));
        assertEquals(roles, jwtTokenProvider.getRolesFromToken(token));
        assertEquals(permissions, jwtTokenProvider.getPermissionsFromToken(token));

        Instant exp = jwtTokenProvider.getExpirationFromToken(token);
        assertNotNull(exp);
        assertTrue(exp.isAfter(Instant.now()));
    }

    @Test
    @DisplayName("Should reject invalid or tampered JWT token")
    void testInvalidToken() {
        assertFalse(jwtTokenProvider.validateToken("invalid.token.structure"));
        assertFalse(jwtTokenProvider.validateToken(""));
        assertFalse(jwtTokenProvider.validateToken(null));
    }
}
