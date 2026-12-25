package com.ecommerce.platform.party.exception;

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

    @ExceptionHandler(PartyNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handlePartyNotFound(PartyNotFoundException ex) {
        log.warn("Party not found: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(ResourceAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleResourceAlreadyExists(ResourceAlreadyExistsException ex) {
        log.warn("Resource already exists: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(InvalidRelationshipException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidRelationship(InvalidRelationshipException ex) {
        log.warn("Invalid party relationship: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(OptimisticLockException.class)
    public ResponseEntity<ApiResponse<Void>> handleOptimisticLock(OptimisticLockException ex) {
        log.warn("Optimistic lock conflict: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(IdentityIntegrationException.class)
    public ResponseEntity<ApiResponse<Void>> handleIdentityIntegration(IdentityIntegrationException ex) {
        log.error("Identity integration failure: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Illegal argument: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("INVALID_ARGUMENT", ex.getMessage(), getExecutionId(), getCorrelationId()));
    }

    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNoResourceFound(org.springframework.web.servlet.resource.NoResourceFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error("RESOURCE_NOT_FOUND", ex.getMessage(), getExecutionId(), getCorrelationId()));
    }
}
