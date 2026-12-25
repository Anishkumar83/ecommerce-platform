package com.ecommerce.platform.data.exception;

/**
 * Thrown when an error occurs during an update or mutation operation.
 */
public class UpdateExecutionException extends PlatformDataAccessException {

    public UpdateExecutionException(String message) {
        super(message);
    }

    public UpdateExecutionException(String message, Throwable cause) {
        super(message, cause);
    }

    public UpdateExecutionException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
