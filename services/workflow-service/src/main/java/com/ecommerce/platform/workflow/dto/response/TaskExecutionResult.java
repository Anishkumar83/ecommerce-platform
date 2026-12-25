package com.ecommerce.platform.workflow.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Collections;
import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskExecutionResult {
    private boolean success;
    private String statusCode;
    @Builder.Default
    private Map<String, Object> responseData = Collections.emptyMap();
    private String errorCode;
    private String errorMessage;
    private boolean retryable;
    private long durationMs;

    public static TaskExecutionResult success(Map<String, Object> responseData, long durationMs) {
        return TaskExecutionResult.builder()
                .success(true)
                .statusCode("SUCCESS")
                .responseData(responseData != null ? responseData : Collections.emptyMap())
                .durationMs(durationMs)
                .build();
    }

    public static TaskExecutionResult failure(String errorCode, String errorMessage, boolean retryable, long durationMs) {
        return TaskExecutionResult.builder()
                .success(false)
                .statusCode("FAILED")
                .errorCode(errorCode)
                .errorMessage(errorMessage)
                .retryable(retryable)
                .durationMs(durationMs)
                .build();
    }
}
