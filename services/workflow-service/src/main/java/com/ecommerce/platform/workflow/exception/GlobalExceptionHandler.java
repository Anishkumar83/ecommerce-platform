package com.ecommerce.platform.workflow.exception;

import com.ecommerce.platform.data.exception.PlatformDataAccessException;
import com.ecommerce.platform.workflow.dto.response.ApiResponse;
import com.ecommerce.platform.workflow.filter.CorrelationIdFilter;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
@NoArgsConstructor
public class GlobalExceptionHandler {

    private String getCorrelationId() {
        String correlationId = MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID);
        return correlationId != null ? correlationId : UUID.randomUUID().toString();
    }

    private String getExecutionId() {
        String executionId = MDC.get(CorrelationIdFilter.MDC_EXECUTION_ID);
        return executionId != null ? executionId : UUID.randomUUID().toString();
    }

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

    @ExceptionHandler(WorkflowException.class)
    public ResponseEntity<ApiResponse<Void>> handleWorkflowException(WorkflowException ex) {
        log.warn("Workflow engine error: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidationException(MethodArgumentNotValidException ex) {
        String errors = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining("; "));
        log.warn("Validation failure: {}", errors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("VALIDATION_FAILED", errors, getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(PlatformDataAccessException.class)
    public ResponseEntity<ApiResponse<Void>> handlePlatformDataAccessException(PlatformDataAccessException ex) {
        log.error("Database access error [operation={}]: {}", ex.getOperation(), ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error("DATABASE_ERROR", "A database error occurred.", getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ApiResponse<Void>> handleSpringDataAccessException(DataAccessException ex) {
        log.error("Spring JDBC data access error: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error("DATABASE_ERROR", "A database access error occurred.", getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Illegal argument: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("INVALID_ARGUMENT", ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGenericException(Exception ex) {
        log.error("Unhandled exception: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error("INTERNAL_SERVER_ERROR", "An unexpected internal error occurred.", getExecutionId(), getCorrelationId()));
    }
}
