package com.ecommerce.platform.web.exception;

import com.ecommerce.platform.web.security.AccessDeniedException;
import com.ecommerce.platform.data.exception.PlatformDataAccessException;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.filter.CorrelationIdFilter;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Base class providing the exception-handling behavior common to every platform service:
 * validation errors, data-access failures (sanitized, no SQL/stack-trace leakage), and a
 * generic catch-all, plus the correlation/execution-id MDC helpers used to build the
 * {@link ApiResponse} error envelope.
 *
 * <p>Deliberately NOT annotated with {@code @RestControllerAdvice} - only concrete
 * per-service subclasses (which add their own domain-specific {@code @ExceptionHandler}
 * methods) are registered as advice beans. Annotating this base class too would cause
 * Spring to register it as an additional, overlapping advice bean.
 */
@Slf4j
public abstract class GlobalExceptionHandlerBase {

    protected String getCorrelationId() {
        String correlationId = MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID);
        return correlationId != null ? correlationId : UUID.randomUUID().toString();
    }

    protected String getExecutionId() {
        String executionId = MDC.get(CorrelationIdFilter.MDC_EXECUTION_ID);
        return executionId != null ? executionId : UUID.randomUUID().toString();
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

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleUnreadableMessage(HttpMessageNotReadableException ex) {
        log.warn("Unreadable request body: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("MALFORMED_REQUEST", "Request body is missing or malformed.", getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        log.warn("Method not allowed: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED)
                .body(ApiResponse.error("METHOD_NOT_ALLOWED", "HTTP method not supported. Only POST is allowed.", getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handlePlatformAccessDenied(AccessDeniedException ex) {
        log.warn("Access denied: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ApiResponse.error("ACCESS_DENIED", ex.getMessage(), getExecutionId(), getCorrelationId()));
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

    // Note: subclasses needing a different response contract for validation or data-access
    // errors (e.g. a different error `code` or combined handler) must override the above
    // methods by exact signature (same name + parameter type) so Spring's
    // ExceptionHandlerMethodResolver treats it as a true Java override rather than a second,
    // ambiguous @ExceptionHandler mapping for the same exception type.

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGenericException(Exception ex) {
        log.error("Unhandled exception: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error("INTERNAL_SERVER_ERROR", "An unexpected internal error occurred.", getExecutionId(), getCorrelationId()));
    }
}
