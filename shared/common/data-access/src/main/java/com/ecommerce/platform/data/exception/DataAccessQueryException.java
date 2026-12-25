package com.ecommerce.platform.data.exception;

public class DataAccessQueryException extends PlatformDataAccessException {
    public DataAccessQueryException(String message) {
        super(message);
    }

    public DataAccessQueryException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessQueryException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
