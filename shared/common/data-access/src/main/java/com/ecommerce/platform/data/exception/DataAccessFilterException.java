package com.ecommerce.platform.data.exception;

public class DataAccessFilterException extends PlatformDataAccessException {
    public DataAccessFilterException(String message) {
        super(message);
    }

    public DataAccessFilterException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessFilterException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
