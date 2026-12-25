package com.ecommerce.platform.data.support;

import com.ecommerce.platform.data.exception.PlatformDataAccessException;

import java.util.regex.Pattern;

/**
 * Defensive utility validating identifiers and sanitizing sensitive runtime data.
 */
public final class SqlSanitizer {

    private static final Pattern VALID_IDENTIFIER = Pattern.compile("^[a-zA-Z_][a-zA-Z0-9_]*(\\.[a-zA-Z_][a-zA-Z0-9_]*)?$");

    private SqlSanitizer() {
    }

    /**
     * Validates that an identifier (column, table, or alias) contains only safe alphanumeric characters.
     *
     * @param identifier Identifier to test
     * @return Validated identifier
     * @throws IllegalArgumentException if identifier contains illegal characters
     */
    public static String validateIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            throw new IllegalArgumentException("Identifier must not be null or blank");
        }
        if (!VALID_IDENTIFIER.matcher(identifier).matches()) {
            throw new IllegalArgumentException("Potentially unsafe SQL identifier rejected: '" + identifier + "'");
        }
        return identifier;
    }

    /**
     * Masks passwords, secret keys, tokens, and credentials in arbitrary text.
     */
    public static String maskSensitive(String input) {
        return PlatformDataAccessException.sanitize(input);
    }
}
