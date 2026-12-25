package com.ecommerce.platform.data.exception;

public class DataAccessCacheException extends PlatformDataAccessException {
    public DataAccessCacheException(String message) {
        super(message);
    }

    public DataAccessCacheException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessCacheException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
