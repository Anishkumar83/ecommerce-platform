package com.ecommerce.platform.data.observability;

import com.ecommerce.platform.data.api.ExecutionMetadata;
import com.ecommerce.platform.data.api.ExecutionOptions;
import lombok.Getter;

import java.time.Duration;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * Contextual metadata about a database operation passed to observability listeners and tracking.
 * Implements {@link DataAccessExecutionContext} to provide traceable execution and correlation IDs.
 */
@Getter
public final class ExecutionContext implements DataAccessExecutionContext {

    private final String executionId;
    private final String correlationId;
    private final String operation;
    private final String operationType;
    private final String sql;
    private final ExecutionOptions options;
    private final long startTimeNanos;
    private final Map<String, Object> attributes;

    public ExecutionContext(String operation, String sql, ExecutionOptions options) {
        this(operation, "SQL", sql, options);
    }

    public ExecutionContext(String operation, String operationType, String sql, ExecutionOptions options) {
        this(
                resolveExecutionId(options),
                resolveCorrelationId(options),
                operation,
                operationType,
                sql,
                options
        );
    }

    public ExecutionContext(
            String executionId,
            String correlationId,
            String operation,
            String sql,
            ExecutionOptions options) {
        this(executionId, correlationId, operation, "SQL", sql, options);
    }

    public ExecutionContext(
            String executionId,
            String correlationId,
            String operation,
            String operationType,
            String sql,
            ExecutionOptions options) {
        this.operation = Objects.requireNonNull(operation, "Operation must not be null");
        this.operationType = operationType != null ? operationType : "SQL";
        this.sql = sql;
        this.options = options != null ? options : ExecutionOptions.DEFAULT;
        this.startTimeNanos = System.nanoTime();
        this.attributes = new HashMap<>(this.options.getAttributes());

        this.executionId = executionId != null ? executionId : UUID.randomUUID().toString();
        this.correlationId = correlationId != null ? correlationId : resolveCorrelationId(options);

        this.attributes.put("executionId", this.executionId);
        if (this.correlationId != null) {
            this.attributes.put("correlationId", this.correlationId);
        }
        this.attributes.put("operationType", this.operationType);
    }

    private static String resolveExecutionId(ExecutionOptions options) {
        if (options != null && options.getAttributes().containsKey("executionId")) {
            return String.valueOf(options.getAttributes().get("executionId"));
        }
        return UUID.randomUUID().toString();
    }

    private static String resolveCorrelationId(ExecutionOptions options) {
        if (options != null) {
            Object corr = options.getAttributes().get("correlationId");
            if (corr == null) {
                corr = options.getAttributes().get("traceId");
            }
            if (corr == null) {
                corr = options.getAttributes().get("X-Correlation-Id");
            }
            if (corr != null) {
                return String.valueOf(corr);
            }
        }
        return DataAccessExecutionContext.getCorrelationId();
    }

    @Override
    public long getDurationMs() {
        return Duration.ofNanos(System.nanoTime() - startTimeNanos).toMillis();
    }

    @Override
    public Map<String, Object> getAttributes() {
        return Collections.unmodifiableMap(attributes);
    }

    public void setAttribute(String key, Object value) {
        this.attributes.put(key, value);
    }

    public ExecutionMetadata toMetadata(boolean success) {
        return toMetadata(0L, false, 0, "UNKNOWN");
    }

    public ExecutionMetadata toMetadata(boolean success, long affectedRows) {
        return toMetadata(affectedRows, false, 0, "UNKNOWN");
    }

    public ExecutionMetadata toMetadata(long affectedRows, boolean cached, int retryCount, String dbType) {
        return ExecutionMetadata.builder()
                .executionId(executionId)
                .correlationId(correlationId)
                .operationType(operationType)
                .durationMs(getDurationMs())
                .retryCount(retryCount)
                .databaseType(dbType != null ? dbType : "UNKNOWN")
                .affectedRows(affectedRows)
                .cached(cached)
                .build();
    }
}
