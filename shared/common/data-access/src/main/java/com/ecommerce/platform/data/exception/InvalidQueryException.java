package com.ecommerce.platform.data.exception;

/**
 * Thrown when a query request contains invalid SQL or improper parameters.
 */
public class InvalidQueryException extends DataAccessQueryException {

    public InvalidQueryException(String message) {
        super(message);
    }

    public InvalidQueryException(String message, Throwable cause) {
        super(message, cause);
    }

    public InvalidQueryException(String operation, String sql, String message) {
        super(operation, sql, message, null);
    }

    public InvalidQueryException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
