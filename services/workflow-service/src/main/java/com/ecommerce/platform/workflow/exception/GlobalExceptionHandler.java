package com.ecommerce.platform.workflow.exception;

import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.exception.GlobalExceptionHandlerBase;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
@NoArgsConstructor
public class GlobalExceptionHandler extends GlobalExceptionHandlerBase {

    @ExceptionHandler(WorkflowDefinitionNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleDefinitionNotFound(WorkflowDefinitionNotFoundException ex) {
        log.warn("Workflow definition not found: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(WorkflowInstanceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleInstanceNotFound(WorkflowInstanceNotFoundException ex) {
        log.warn("Workflow instance not found: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(InvalidWorkflowTransitionException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidTransition(InvalidWorkflowTransitionException ex) {
        log.warn("Invalid workflow transition: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(WorkflowValidationException.class)
    public ResponseEntity<ApiResponse<Void>> handleWorkflowValidation(WorkflowValidationException ex) {
        log.warn("Workflow validation failure: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(TaskExecutionException.class)
    public ResponseEntity<ApiResponse<Void>> handleTaskExecution(TaskExecutionException ex) {
        log.error("Workflow task execution failure: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(WorkflowConcurrencyException.class)
    public ResponseEntity<ApiResponse<Void>> handleConcurrency(WorkflowConcurrencyException ex) {
        log.warn("Workflow concurrency conflict: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(WorkflowException.class)
    public ResponseEntity<ApiResponse<Void>> handleWorkflowException(WorkflowException ex) {
        log.warn("Workflow engine error: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Illegal argument: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("INVALID_ARGUMENT", ex.getMessage(), getExecutionId(), getCorrelationId()));
    }
}
