package com.ecommerce.platform.workflow.exception;

public class WorkflowConcurrencyException extends WorkflowException {
    public WorkflowConcurrencyException(String message) {
        super("OPTIMISTIC_LOCK_CONFLICT", message);
    }
}
