package com.ecommerce.platform.data.exception;

public class DataAccessMappingException extends PlatformDataAccessException {
    public DataAccessMappingException(String message) {
        super(message);
    }

    public DataAccessMappingException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessMappingException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
