package com.ecommerce.platform.workflow.exception;

import lombok.Getter;

import java.util.List;

@Getter
public class WorkflowValidationException extends WorkflowException {
    private final List<String> validationErrors;

    public WorkflowValidationException(String message, List<String> validationErrors) {
        super("WORKFLOW_VALIDATION_FAILED", message + (validationErrors != null && !validationErrors.isEmpty() ? ": " + String.join("; ", validationErrors) : ""));
        this.validationErrors = validationErrors;
    }
}
