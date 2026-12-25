package com.ecommerce.platform.data.exception;

public class DataAccessTimeoutException extends PlatformDataAccessException {
    public DataAccessTimeoutException(String message) {
        super(message);
    }

    public DataAccessTimeoutException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessTimeoutException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
