package com.ecommerce.platform.data.exception;

/**
 * Thrown when pagination parameters violate constraints (e.g. negative page, excessive page size).
 */
public class InvalidPaginationException extends DataAccessPaginationException {

    public InvalidPaginationException(String message) {
        super(message);
    }

    public InvalidPaginationException(String message, Throwable cause) {
        super(message, cause);
    }
}
