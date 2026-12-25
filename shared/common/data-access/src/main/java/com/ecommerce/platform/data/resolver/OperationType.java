package com.ecommerce.platform.data.resolver;

import java.util.Objects;

/**
 * Extensible identifier for database operation types.
 * Allows both platform-standard operations and custom service-defined operations.
 */
@FunctionalInterface
public interface OperationType {

    String name();

    OperationType QUERY = () -> "QUERY";
    OperationType UPDATE = () -> "UPDATE";
    OperationType BATCH = () -> "BATCH";
    OperationType CRUD = () -> "CRUD";

    static OperationType of(String name) {
        Objects.requireNonNull(name, "Operation name must not be null");
        String normalized = name.trim().toUpperCase();
        return () -> normalized;
    }
}
