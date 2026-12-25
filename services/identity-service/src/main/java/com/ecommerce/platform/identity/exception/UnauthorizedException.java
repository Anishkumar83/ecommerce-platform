package com.ecommerce.platform.identity.exception;

public class UnauthorizedException extends IdentityException {
    public UnauthorizedException(String message) {
        super("UNAUTHORIZED", message);
    }
}
