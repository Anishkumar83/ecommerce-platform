package com.ecommerce.platform.data.exception;

public class DataAccessConfigurationException extends PlatformDataAccessException {
    public DataAccessConfigurationException(String message) {
        super(message);
    }

    public DataAccessConfigurationException(String message, Throwable cause) {
        super(message, cause);
    }
}
