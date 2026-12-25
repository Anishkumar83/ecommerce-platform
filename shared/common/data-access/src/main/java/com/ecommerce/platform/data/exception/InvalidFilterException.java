package com.ecommerce.platform.data.exception;

/**
 * Thrown when a filter criteria violates security whitelisting or has invalid operators.
 */
public class InvalidFilterException extends DataAccessFilterException {

    public InvalidFilterException(String message) {
        super(message);
    }

    public InvalidFilterException(String message, Throwable cause) {
        super(message, cause);
    }
}
