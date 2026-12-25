package com.ecommerce.platform.data.exception;

public class DataAccessConstraintException extends PlatformDataAccessException {
    public DataAccessConstraintException(String message) {
        super(message);
    }

    public DataAccessConstraintException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessConstraintException(String operation, String sql, String message, Throwable cause) {
        super(operation, sql, message, cause);
    }
}
