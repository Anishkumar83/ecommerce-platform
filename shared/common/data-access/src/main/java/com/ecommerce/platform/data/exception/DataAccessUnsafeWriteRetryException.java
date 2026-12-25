package com.ecommerce.platform.data.exception;

/**
 * Thrown when a transient failure occurs during a mutation/write operation,
 * but retries are disallowed to prevent non-idempotent duplicate modifications.
 */
public class DataAccessUnsafeWriteRetryException extends PlatformDataAccessException {

    public DataAccessUnsafeWriteRetryException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }

    public DataAccessUnsafeWriteRetryException(String message) {
        super(message);
    }
}
