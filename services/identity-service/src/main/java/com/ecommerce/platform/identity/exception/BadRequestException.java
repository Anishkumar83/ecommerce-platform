package com.ecommerce.platform.identity.exception;

public class BadRequestException extends IdentityException {
    public BadRequestException(String message) {
        super("BAD_REQUEST", message);
    }
}
