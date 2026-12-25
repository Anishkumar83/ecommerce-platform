package com.ecommerce.platform.party.exception;

public class IdentityIntegrationException extends RuntimeException {
    private final String errorCode;

    public IdentityIntegrationException(String message) {
        super(message);
        this.errorCode = "IDENTITY_INTEGRATION_ERROR";
    }

    public IdentityIntegrationException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public IdentityIntegrationException(String message, Throwable cause) {
        super(message, cause);
        this.errorCode = "IDENTITY_INTEGRATION_ERROR";
    }

    public String getErrorCode() {
        return errorCode;
    }
}
