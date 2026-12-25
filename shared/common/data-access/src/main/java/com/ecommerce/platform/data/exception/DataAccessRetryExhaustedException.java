package com.ecommerce.platform.data.exception;

public class DataAccessRetryExhaustedException extends PlatformDataAccessException {

    private final int attempts;

    public DataAccessRetryExhaustedException(String message, int attempts, Throwable cause) {
        super(message + " (exhausted after " + attempts + " attempts)", cause);
        this.attempts = attempts;
    }

    public DataAccessRetryExhaustedException(String operation, String sql, int attempts, Throwable cause) {
        super(operation, sql, "Retry attempts exhausted after " + attempts + " attempts", cause);
        this.attempts = attempts;
    }

    public int getAttempts() {
        return attempts;
    }
}
