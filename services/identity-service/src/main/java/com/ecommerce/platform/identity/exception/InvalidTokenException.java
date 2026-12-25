package com.ecommerce.platform.identity.exception;

public class InvalidTokenException extends IdentityException {
    public InvalidTokenException(String message) {
        super("INVALID_TOKEN", message);
    }
}
