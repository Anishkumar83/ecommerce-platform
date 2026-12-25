package com.ecommerce.platform.data.support;

import java.sql.Timestamp;
import java.time.Instant;

/**
 * Null-safe conversions between domain instants and JDBC timestamps.
 */
public final class Timestamps {

    private Timestamps() {
    }

    public static Timestamp toTimestamp(Instant instant) {
        return instant != null ? Timestamp.from(instant) : null;
    }
}
