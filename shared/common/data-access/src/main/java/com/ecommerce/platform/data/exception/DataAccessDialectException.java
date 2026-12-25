package com.ecommerce.platform.data.exception;

public class DataAccessDialectException extends PlatformDataAccessException {
    public DataAccessDialectException(String message) {
        super(message);
    }

    public DataAccessDialectException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessDialectException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
