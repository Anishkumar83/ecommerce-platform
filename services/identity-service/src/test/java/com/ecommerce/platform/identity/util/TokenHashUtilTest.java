package com.ecommerce.platform.identity.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("TokenHashUtil Tests")
class TokenHashUtilTest {

    @Test
    @DisplayName("Should produce consistent SHA-256 hex string")
    void testHashDeterminism() {
        String input = "test-refresh-token-12345";
        String hash1 = TokenHashUtil.hash(input);
        String hash2 = TokenHashUtil.hash(input);

        assertNotNull(hash1);
        assertEquals(64, hash1.length());
        assertEquals(hash1, hash2);
    }

    @Test
    @DisplayName("Should reject null or empty input")
    void testRejectInvalidInput() {
        assertThrows(IllegalArgumentException.class, () -> TokenHashUtil.hash(null));
        assertThrows(IllegalArgumentException.class, () -> TokenHashUtil.hash("   "));
    }

    @Test
    @DisplayName("Should produce different hashes for different inputs")
    void testDifferentInputs() {
        String hash1 = TokenHashUtil.hash("token-a");
        String hash2 = TokenHashUtil.hash("token-b");
        assertNotEquals(hash1, hash2);
    }
}
