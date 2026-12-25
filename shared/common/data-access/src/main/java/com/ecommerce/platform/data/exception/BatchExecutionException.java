package com.ecommerce.platform.data.exception;

/**
 * Thrown when an error occurs during batch mutation execution.
 */
public class BatchExecutionException extends PlatformDataAccessException {

    public BatchExecutionException(String message) {
        super(message);
    }

    public BatchExecutionException(String message, Throwable cause) {
        super(message, cause);
    }

    public BatchExecutionException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
