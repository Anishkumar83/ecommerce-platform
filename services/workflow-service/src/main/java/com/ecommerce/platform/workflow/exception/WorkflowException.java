package com.ecommerce.platform.workflow.exception;

import lombok.Getter;

@Getter
public class WorkflowException extends RuntimeException {
    private final String errorCode;

    public WorkflowException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public WorkflowException(String errorCode, String message, Throwable cause) {
        super(message, cause);
        this.errorCode = errorCode;
    }
}
