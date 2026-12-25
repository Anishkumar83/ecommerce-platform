package com.ecommerce.platform.workflow.exception;

public class InvalidWorkflowTransitionException extends WorkflowException {
    public InvalidWorkflowTransitionException(String currentState, String actionCode, String reason) {
        super("INVALID_WORKFLOW_TRANSITION",
                String.format("Cannot execute action '%s' in state '%s': %s", actionCode, currentState, reason));
    }

    public InvalidWorkflowTransitionException(String message) {
        super("INVALID_WORKFLOW_TRANSITION", message);
    }
}
