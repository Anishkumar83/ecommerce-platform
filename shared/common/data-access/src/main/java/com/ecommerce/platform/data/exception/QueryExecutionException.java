package com.ecommerce.platform.data.exception;

/**
 * Thrown when an error occurs during query execution.
 */
public class QueryExecutionException extends DataAccessQueryException {

    public QueryExecutionException(String message) {
        super(message);
    }

    public QueryExecutionException(String message, Throwable cause) {
        super(message, cause);
    }

    public QueryExecutionException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
