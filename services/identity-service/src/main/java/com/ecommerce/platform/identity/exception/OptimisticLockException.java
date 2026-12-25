package com.ecommerce.platform.identity.exception;

public class OptimisticLockException extends IdentityException {
    public OptimisticLockException(String message) {
        super("CONCURRENT_MODIFICATION", message);
    }
}
