package com.ecommerce.platform.party.exception;

public class InvalidRelationshipException extends RuntimeException {
    private final String errorCode;

    public InvalidRelationshipException(String message) {
        super(message);
        this.errorCode = "INVALID_RELATIONSHIP";
    }

    public InvalidRelationshipException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
