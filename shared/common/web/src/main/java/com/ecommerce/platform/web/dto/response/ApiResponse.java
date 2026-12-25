package com.ecommerce.platform.web.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Standard API response envelope shared across all platform service endpoints.
 *
 * @param <T> Payload data type
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {
    private boolean success;
    private String code;
    private String message;
    private T data;
    private String executionId;
    private String correlationId;
    private Instant timestamp;

    public static <T> ApiResponse<T> success(String code, String message, T data, String executionId, String correlationId) {
        return ApiResponse.<T>builder()
                .success(true)
                .code(code)
                .message(message)
                .data(data)
                .executionId(executionId)
                .correlationId(correlationId)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> success(String code, String message, T data) {
        return success(code, message, data, null, null);
    }

    public static <T> ApiResponse<T> success(T data, String message) {
        return success("SUCCESS", message, data, null, null);
    }

    public static <T> ApiResponse<T> success(T data) {
        return success("SUCCESS", "Operation completed successfully", data, null, null);
    }

    public static <T> ApiResponse<T> error(String code, String message, String executionId, String correlationId) {
        return ApiResponse.<T>builder()
                .success(false)
                .code(code)
                .message(message)
                .data(null)
                .executionId(executionId)
                .correlationId(correlationId)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> error(String code, String message) {
        return error(code, message, null, null);
    }
}
