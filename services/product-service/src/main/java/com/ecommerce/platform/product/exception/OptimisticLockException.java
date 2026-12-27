package com.ecommerce.platform.product.exception;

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

    /** Fails when a version-checked statement matched no row, so a lost update is never reported as success. */
    public static int requireUpdated(int affectedRows, String entity, Object id) {
        if (affectedRows == 0) {
            throw new OptimisticLockException("Concurrent modification detected for " + entity + " ID: " + id);
        }
        return affectedRows;
    }
}
