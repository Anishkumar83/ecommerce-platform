package com.ecommerce.platform.order.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** A request that is understood but cannot be carried out. The message is shown to the user. */
@Getter
public class OrderException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    private OrderException(HttpStatus status, String errorCode, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
        this.errorCode = errorCode;
    }

    public static OrderException notFound(String message) {
        return new OrderException(HttpStatus.NOT_FOUND, "NOT_FOUND", message, null);
    }

    public static OrderException conflict(String message) {
        return new OrderException(HttpStatus.CONFLICT, "CONFLICT", message, null);
    }

    public static OrderException invalid(String message) {
        return new OrderException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message, null);
    }

    public static OrderException unavailable(String message, Throwable cause) {
        return new OrderException(HttpStatus.BAD_GATEWAY, "SERVICE_UNAVAILABLE", message, cause);
    }
}
