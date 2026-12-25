package com.ecommerce.platform.data.exception;

/**
 * Thrown when all retry attempts for an operation have been exhausted.
 */
public class RetryExhaustedException extends DataAccessRetryExhaustedException {

    public RetryExhaustedException(String message, int attempts, Throwable cause) {
        super(message, attempts, cause);
    }

    public RetryExhaustedException(String operation, String sql, int attempts, Throwable cause) {
        super(operation, sql, attempts, cause);
    }
}
