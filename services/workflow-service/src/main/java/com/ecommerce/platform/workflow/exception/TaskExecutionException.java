package com.ecommerce.platform.workflow.exception;

import lombok.Getter;

@Getter
public class TaskExecutionException extends WorkflowException {
    private final boolean retryable;

    public TaskExecutionException(String message, boolean retryable) {
        super("TASK_EXECUTION_FAILED", message);
        this.retryable = retryable;
    }

    public TaskExecutionException(String message, boolean retryable, Throwable cause) {
        super("TASK_EXECUTION_FAILED", message, cause);
        this.retryable = retryable;
    }
}
