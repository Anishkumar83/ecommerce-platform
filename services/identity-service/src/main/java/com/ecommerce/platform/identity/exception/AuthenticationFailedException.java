package com.ecommerce.platform.identity.exception;

public class AuthenticationFailedException extends IdentityException {
    public AuthenticationFailedException(String message) {
        super("AUTHENTICATION_FAILED", message);
    }
}
