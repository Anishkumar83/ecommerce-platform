package com.ecommerce.platform.identity.exception;

public class TooManyAttemptsException extends IdentityException {
    public TooManyAttemptsException(String message) {
        super("TOO_MANY_ATTEMPTS", message);
    }
}
