package com.ecommerce.platform.product.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** A request that is understood but cannot be carried out. The message is shown to the user. */
@Getter
public class ProductException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    private ProductException(HttpStatus status, String errorCode, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
        this.errorCode = errorCode;
    }

    public static ProductException notFound(String message) {
        return new ProductException(HttpStatus.NOT_FOUND, "NOT_FOUND", message, null);
    }

    public static ProductException conflict(String message) {
        return new ProductException(HttpStatus.CONFLICT, "CONFLICT", message, null);
    }

    public static ProductException invalid(String message) {
        return new ProductException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message, null);
    }

    public static ProductException unavailable(String message, Throwable cause) {
        return new ProductException(HttpStatus.BAD_GATEWAY, "SERVICE_UNAVAILABLE", message, cause);
    }

    public static ProductException partyServiceFailed(Throwable cause) {
        return new ProductException(HttpStatus.BAD_GATEWAY, "PARTY_SERVICE_UNAVAILABLE",
                "The seller could not be checked. Try again in a moment.", cause);
    }
}
