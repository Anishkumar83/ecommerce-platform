package com.ecommerce.platform.party.exception;

public class PartyNotFoundException extends RuntimeException {
    private final String errorCode;

    public PartyNotFoundException(String message) {
        super(message);
        this.errorCode = "PARTY_NOT_FOUND";
    }

    public PartyNotFoundException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
