package com.ecommerce.platform.party.exception;

public class ResourceAlreadyExistsException extends RuntimeException {
    private final String errorCode;

    public ResourceAlreadyExistsException(String message) {
        super(message);
        this.errorCode = "RESOURCE_ALREADY_EXISTS";
    }

    public ResourceAlreadyExistsException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
