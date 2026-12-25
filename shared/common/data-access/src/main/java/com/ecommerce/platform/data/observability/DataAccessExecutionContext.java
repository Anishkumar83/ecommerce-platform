package com.ecommerce.platform.data.observability;

import java.util.Map;

/**
 * Contract for contextual metadata and traceability of a data access operation.
 * Also provides static thread-local correlation ID management for distributed tracing.
 */
public interface DataAccessExecutionContext {

    ThreadLocal<String> CURRENT_CORRELATION_ID = new ThreadLocal<>();

    /**
     * Sets the correlation ID for the current thread.
     */
    static void setCorrelationId(String correlationId) {
        if (correlationId == null) {
            CURRENT_CORRELATION_ID.remove();
        } else {
            CURRENT_CORRELATION_ID.set(correlationId);
        }
    }

    /**
     * Gets the correlation ID bound to the current thread, or null if none.
     */
    static String getCorrelationId() {
        return CURRENT_CORRELATION_ID.get();
    }

    /**
     * Clears the correlation ID for the current thread to prevent memory leaks.
     */
    static void clear() {
        CURRENT_CORRELATION_ID.remove();
    }

    /**
     * Unique identifier for this specific data access operation invocation.
     */
    String getExecutionId();

    /**
     * Logical operation name (e.g., "query-by-id", "update-status").
     */
    String getOperation();

    /**
     * High-level operation category (e.g., "QUERY", "UPDATE", "BATCH", "PAGINATION").
     */
    String getOperationType();

    /**
     * The SQL statement being executed, if applicable.
     */
    String getSql();

    /**
     * High-precision start timestamp in nanoseconds.
     */
    long getStartTimeNanos();

    /**
     * Elapsed duration in milliseconds since start.
     */
    long getDurationMs();

    /**
     * Read-only view of context attributes.
     */
    Map<String, Object> getAttributes();
}
