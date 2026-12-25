package com.ecommerce.platform.workflow.exception;

public class WorkflowDefinitionNotFoundException extends WorkflowException {
    public WorkflowDefinitionNotFoundException(String message) {
        super("WORKFLOW_DEFINITION_NOT_FOUND", message);
    }
}
