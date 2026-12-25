package com.ecommerce.platform.workflow.exception;

public class WorkflowInstanceNotFoundException extends WorkflowException {
    public WorkflowInstanceNotFoundException(String message) {
        super("WORKFLOW_INSTANCE_NOT_FOUND", message);
    }
}
