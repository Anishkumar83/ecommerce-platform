package com.ecommerce.platform.data.support;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SqlSanitizerTest {

    @Test
    @DisplayName("Validates clean column and table identifiers")
    void testValidIdentifiers() {
        assertEquals("user_id", SqlSanitizer.validateIdentifier("user_id"));
        assertEquals("orders.created_at", SqlSanitizer.validateIdentifier("orders.created_at"));
        assertEquals("p.unit_price", SqlSanitizer.validateIdentifier("p.unit_price"));
    }

    @Test
    @DisplayName("Rejects malicious or illegal identifiers")
    void testRejectsMaliciousIdentifiers() {
        assertThrows(IllegalArgumentException.class, () -> SqlSanitizer.validateIdentifier("id; DROP TABLE users;"));
        assertThrows(IllegalArgumentException.class, () -> SqlSanitizer.validateIdentifier("col--comment"));
        assertThrows(IllegalArgumentException.class, () -> SqlSanitizer.validateIdentifier("123invalid"));
        assertThrows(IllegalArgumentException.class, () -> SqlSanitizer.validateIdentifier("name union select"));
        assertThrows(IllegalArgumentException.class, () -> SqlSanitizer.validateIdentifier(""));
        assertThrows(IllegalArgumentException.class, () -> SqlSanitizer.validateIdentifier(null));
    }

    @Test
    @DisplayName("Masks sensitive credentials and keys in strings")
    void testMaskSensitive() {
        String input = "Host: localhost; password=TopSecret; token=Bearer12345; auth=ok";
        String masked = SqlSanitizer.maskSensitive(input);

        assertFalse(masked.contains("TopSecret"));
        assertFalse(masked.contains("Bearer12345"));
        assertTrue(masked.contains("password=*****"));
        assertTrue(masked.contains("token=*****"));
    }
}
