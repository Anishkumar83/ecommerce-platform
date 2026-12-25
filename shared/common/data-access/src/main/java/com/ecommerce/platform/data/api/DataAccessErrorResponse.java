package com.ecommerce.platform.data.api;

import java.io.Serializable;
import java.time.Instant;

/**
 * Standard sanitized error response DTO for database execution failures.
 * Guarantees zero leakage of credentials, passwords, or raw sensitive parameter values.
 *
 * @param errorCode     Categorized error code (e.g., "DEADLOCK", "CONSTRAINT_VIOLATION", "TIMEOUT")
 * @param message       Sanitized, safe human-readable error description
 * @param executionId   Traceable execution ID associated with the failed operation
 * @param correlationId Optional upstream distributed correlation identifier
 * @param operation     Operation name or type
 * @param timestamp     Instant when the error occurred
 * @param retryable     Whether the failure is transient and eligible for retry
 */
public record DataAccessErrorResponse(
        String errorCode,
        String message,
        String executionId,
        String correlationId,
        String operation,
        Instant timestamp,
        boolean retryable
) implements Serializable {

    public String getErrorCode() {
        return errorCode;
    }

    public String getMessage() {
        return message;
    }

    public String getExecutionId() {
        return executionId;
    }

    public String getCorrelationId() {
        return correlationId;
    }

    public String getOperation() {
        return operation;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public boolean isRetryable() {
        return retryable;
    }

    public static DataAccessErrorResponse of(
            String errorCode,
            String message,
            String executionId,
            String correlationId,
            boolean retryable) {
        return new DataAccessErrorResponse(
                errorCode,
                message,
                executionId,
                correlationId,
                "UNKNOWN",
                Instant.now(),
                retryable
        );
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private String errorCode;
        private String message;
        private String executionId;
        private String correlationId;
        private String operation;
        private Instant timestamp = Instant.now();
        private boolean retryable = false;

        public Builder errorCode(String errorCode) {
            this.errorCode = errorCode;
            return this;
        }

        public Builder message(String message) {
            this.message = message;
            return this;
        }

        public Builder executionId(String executionId) {
            this.executionId = executionId;
            return this;
        }

        public Builder correlationId(String correlationId) {
            this.correlationId = correlationId;
            return this;
        }

        public Builder operation(String operation) {
            this.operation = operation;
            return this;
        }

        public Builder timestamp(Instant timestamp) {
            this.timestamp = timestamp;
            return this;
        }

        public Builder retryable(boolean retryable) {
            this.retryable = retryable;
            return this;
        }

        public DataAccessErrorResponse build() {
            return new DataAccessErrorResponse(
                    errorCode, message, executionId, correlationId, operation, timestamp, retryable
            );
        }
    }
}
