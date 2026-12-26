package com.ecommerce.platform.product.exception;

import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.exception.GlobalExceptionHandlerBase;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends GlobalExceptionHandlerBase {

    @ExceptionHandler(ProductException.class)
    public ResponseEntity<ApiResponse<Void>> handleProduct(ProductException ex) {
        log.warn("{}: {}", ex.getErrorCode(), ex.getMessage(), ex.getCause());
        return respond(ex.getStatus(), ex.getErrorCode(), ex.getMessage());
    }

    @ExceptionHandler(OptimisticLockException.class)
    public ResponseEntity<ApiResponse<Void>> handleOptimisticLock(OptimisticLockException ex) {
        log.warn("Optimistic lock conflict: {}", ex.getMessage());
        return respond(HttpStatus.CONFLICT, ex.getErrorCode(), "Somebody else changed this in the meantime. Reload it and try again.");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleTooLarge(MaxUploadSizeExceededException ex) {
        return respond(HttpStatus.CONTENT_TOO_LARGE, "FILE_TOO_LARGE", "This picture is larger than 5 MB.");
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNoResource(NoResourceFoundException ex) {
        return respond(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", ex.getMessage());
    }

    private ResponseEntity<ApiResponse<Void>> respond(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(ApiResponse.error(code, message, getExecutionId(), getCorrelationId()));
    }
}
