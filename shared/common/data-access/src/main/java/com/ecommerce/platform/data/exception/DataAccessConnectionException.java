package com.ecommerce.platform.data.exception;

public class DataAccessConnectionException extends PlatformDataAccessException {
    public DataAccessConnectionException(String message) {
        super(message);
    }

    public DataAccessConnectionException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessConnectionException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
