package com.ecommerce.platform.data.exception;

/**
 * Base unchecked exception for all data access failures in the platform.
 */
public abstract class DataAccessException extends RuntimeException {

    public DataAccessException(String message) {
        super(message);
    }

    public DataAccessException(String message, Throwable cause) {
        super(message, cause);
    }
}
