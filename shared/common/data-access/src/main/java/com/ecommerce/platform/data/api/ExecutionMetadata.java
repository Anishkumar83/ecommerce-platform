package com.ecommerce.platform.data.api;

import java.io.Serializable;
import java.time.Duration;
import java.time.Instant;

/**
 * Immutable metadata describing the execution characteristics of a completed database operation.
 *
 * @param executionId   Unique execution identifier
 * @param correlationId Optional distributed tracing correlation identifier
 * @param operationType High-level operation category (e.g. "QUERY", "UPDATE", "BATCH")
 * @param durationMs    Total elapsed execution time in milliseconds
 * @param retryCount    Number of retry attempts executed (0 if succeeded on first attempt)
 * @param databaseType  Resolved database dialect/product name
 * @param affectedRows  Number of rows affected or returned
 * @param cached        Whether this result was served from cache
 */
public record ExecutionMetadata(
        String executionId,
        String correlationId,
        String operationType,
        long durationMs,
        int retryCount,
        String databaseType,
        long affectedRows,
        boolean cached
) implements Serializable {

    public String getExecutionId() {
        return executionId;
    }

    public String getCorrelationId() {
        return correlationId;
    }

    public String getOperationType() {
        return operationType;
    }

    public String getOperation() {
        return operationType;
    }

    public long getDurationMs() {
        return durationMs;
    }

    public Duration getDuration() {
        return Duration.ofMillis(durationMs);
    }

    public int getRetryCount() {
        return retryCount;
    }

    public String getDatabaseType() {
        return databaseType;
    }

    public long getAffectedRows() {
        return affectedRows;
    }

    public boolean isCached() {
        return cached;
    }

    public boolean isSuccess() {
        return true;
    }

    public Instant getTimestamp() {
        return Instant.now();
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private String executionId;
        private String correlationId;
        private String operationType = "UNKNOWN";
        private long durationMs = 0;
        private int retryCount = 0;
        private String databaseType = "UNKNOWN";
        private long affectedRows = 0;
        private boolean cached = false;

        public Builder executionId(String executionId) {
            this.executionId = executionId;
            return this;
        }

        public Builder correlationId(String correlationId) {
            this.correlationId = correlationId;
            return this;
        }

        public Builder operationType(String operationType) {
            this.operationType = operationType;
            return this;
        }

        public Builder operation(String operation) {
            this.operationType = operation;
            return this;
        }

        public Builder durationMs(long durationMs) {
            this.durationMs = durationMs;
            return this;
        }

        public Builder duration(Duration duration) {
            if (duration != null) {
                this.durationMs = duration.toMillis();
            }
            return this;
        }

        public Builder retryCount(int retryCount) {
            this.retryCount = retryCount;
            return this;
        }

        public Builder databaseType(String databaseType) {
            this.databaseType = databaseType;
            return this;
        }

        public Builder affectedRows(long affectedRows) {
            this.affectedRows = affectedRows;
            return this;
        }

        public Builder cached(boolean cached) {
            this.cached = cached;
            return this;
        }

        public Builder success(boolean success) {
            return this;
        }

        public Builder timestamp(Instant timestamp) {
            return this;
        }

        public ExecutionMetadata build() {
            return new ExecutionMetadata(
                    executionId, correlationId, operationType, durationMs,
                    retryCount, databaseType, affectedRows, cached
            );
        }
    }
}
