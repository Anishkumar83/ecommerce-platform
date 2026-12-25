package com.ecommerce.platform.party.exception;

public class OptimisticLockException extends RuntimeException {
    private final String errorCode;

    public OptimisticLockException(String message) {
        super(message);
        this.errorCode = "OPTIMISTIC_LOCK_CONFLICT";
    }

    public OptimisticLockException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
