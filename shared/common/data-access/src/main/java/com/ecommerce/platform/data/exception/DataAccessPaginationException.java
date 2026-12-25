package com.ecommerce.platform.data.exception;

public class DataAccessPaginationException extends PlatformDataAccessException {
    public DataAccessPaginationException(String message) {
        super(message);
    }

    public DataAccessPaginationException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessPaginationException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
