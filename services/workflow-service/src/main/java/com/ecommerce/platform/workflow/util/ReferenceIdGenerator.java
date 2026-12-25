package com.ecommerce.platform.workflow.util;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Objects;

/**
 * Thread-safe, collision-resistant deterministic generator for public workflow reference IDs.
 * Format: [PREFIX][YYYYMMddHHmmss][8-HEX-RANDOM]
 */
@Component
public class ReferenceIdGenerator {

    private static final DateTimeFormatter TIMESTAMP_FORMATTER = DateTimeFormatter.ofPattern("yyyyMMddHHmmss")
            .withZone(ZoneOffset.UTC);
    private static final SecureRandom RANDOM = new SecureRandom();

    public static String generate(String prefix) {
        Objects.requireNonNull(prefix, "Prefix must not be null");
        String timestamp = TIMESTAMP_FORMATTER.format(Instant.now());
        byte[] randomBytes = new byte[4];
        RANDOM.nextBytes(randomBytes);
        StringBuilder hex = new StringBuilder();
        for (byte b : randomBytes) {
            hex.append(String.format("%02X", b));
        }
        return prefix + timestamp + hex;
    }
}
