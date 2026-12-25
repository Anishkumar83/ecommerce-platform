package com.ecommerce.platform.workflow.engine.failure;

import com.ecommerce.platform.workflow.dto.response.TaskExecutionResult;
import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import lombok.extern.slf4j.Slf4j;

@Slf4j
public class FailureClassifier {

    public FailureCategory classify(TaskExecutionResult result, RetryPolicyConfig retryPolicy) {
        if (result == null) {
            return FailureCategory.UNKNOWN;
        }

        String errorCode = result.getErrorCode() != null ? result.getErrorCode().toUpperCase().trim() : "";
        String errorMessage = result.getErrorMessage() != null ? result.getErrorMessage().toUpperCase().trim() : "";

        // 1. Check non-retryable error codes explicitly configured in RetryPolicy
        if (retryPolicy != null && retryPolicy.getNonRetryableErrorCodes() != null) {
            for (String nonRetryable : retryPolicy.getNonRetryableErrorCodes()) {
                if (nonRetryable != null && nonRetryable.equalsIgnoreCase(errorCode)) {
                    log.debug("Error code '{}' matches configured nonRetryableErrorCodes", errorCode);
                    return categorizeNonRetryableCode(errorCode, errorMessage);
                }
            }
        }

        // 2. Check retryable error codes explicitly configured in RetryPolicy
        if (retryPolicy != null && retryPolicy.getRetryableErrorCodes() != null && !retryPolicy.getRetryableErrorCodes().isEmpty()) {
            for (String retryableCode : retryPolicy.getRetryableErrorCodes()) {
                if (retryableCode != null && retryableCode.equalsIgnoreCase(errorCode)) {
                    log.debug("Error code '{}' matches configured retryableErrorCodes", errorCode);
                    return FailureCategory.TRANSIENT_TECHNICAL;
                }
            }
        }

        // 3. Check HTTP status code patterns (e.g. "HTTP_400", "400", etc.)
        Integer httpStatus = parseHttpStatus(errorCode);
        if (httpStatus != null) {
            if (httpStatus == 400) {
                return FailureCategory.VALIDATION_FAILURE;
            }
            if (httpStatus == 401 || httpStatus == 403) {
                return FailureCategory.AUTH_FAILURE;
            }
            if (httpStatus == 404 || httpStatus == 405 || httpStatus == 415) {
                return FailureCategory.PERMANENT_TECHNICAL;
            }
            if (httpStatus == 422) {
                return FailureCategory.BUSINESS_FAILURE;
            }
            if (httpStatus == 408 || httpStatus == 429 || httpStatus >= 500) {
                return FailureCategory.TRANSIENT_TECHNICAL;
            }
        }

        // 4. Standard technical and business keywords in error code
        if (errorCode.contains("CONNECT") || errorCode.contains("TIMEOUT")
                || errorCode.contains("NETWORK") || errorCode.contains("UNAVAILABLE")
                || errorCode.contains("SOCKET") || errorCode.contains("THROTTLED")) {
            return FailureCategory.TRANSIENT_TECHNICAL;
        }

        if (errorCode.contains("VALIDATION") || errorCode.contains("INVALID_INPUT") || errorCode.contains("SCHEMA")) {
            return FailureCategory.VALIDATION_FAILURE;
        }

        if (errorCode.contains("AUTH") || errorCode.contains("UNAUTHORIZED") || errorCode.contains("FORBIDDEN")) {
            return FailureCategory.AUTH_FAILURE;
        }

        if (errorCode.contains("BUSINESS") || errorCode.contains("REJECT")
                || errorCode.contains("KYC") || errorCode.contains("PAN")
                || errorCode.contains("NOT_ELIGIBLE") || errorCode.contains("DUPLICATE_ENTITY")) {
            return FailureCategory.BUSINESS_FAILURE;
        }

        if (errorCode.contains("NOT_FOUND") || errorCode.contains("UNSUPPORTED") || errorCode.contains("HANDLER")) {
            return FailureCategory.PERMANENT_TECHNICAL;
        }

        // 5. Explicit retryable flag from executor result
        if (result.isRetryable()) {
            return FailureCategory.TRANSIENT_TECHNICAL;
        }

        // 6. Inspect error message content for business or technical cues
        if (errorMessage.contains("REJECTED") || errorMessage.contains("INVALID") || errorMessage.contains("BUSINESS")) {
            return FailureCategory.BUSINESS_FAILURE;
        }

        if (errorMessage.contains("UNAUTHORIZED") || errorMessage.contains("FORBIDDEN") || errorMessage.contains("AUTHENTICATION")) {
            return FailureCategory.AUTH_FAILURE;
        }

        return FailureCategory.UNKNOWN;
    }

    private FailureCategory categorizeNonRetryableCode(String errorCode, String errorMessage) {
        if (errorCode.contains("400") || errorCode.contains("VALIDATION")) {
            return FailureCategory.VALIDATION_FAILURE;
        }
        if (errorCode.contains("401") || errorCode.contains("403") || errorCode.contains("AUTH")) {
            return FailureCategory.AUTH_FAILURE;
        }
        if (errorCode.contains("422") || errorCode.contains("BIZ") || errorCode.contains("BUSINESS")
                || errorCode.contains("KYC") || errorCode.contains("REJECT")) {
            return FailureCategory.BUSINESS_FAILURE;
        }
        return FailureCategory.PERMANENT_TECHNICAL;
    }

    private Integer parseHttpStatus(String code) {
        if (code == null || code.isBlank()) return null;
        try {
            if (code.startsWith("HTTP_")) {
                return Integer.parseInt(code.substring(5));
            }
            if (code.matches("^\\d{3}$")) {
                return Integer.parseInt(code);
            }
        } catch (NumberFormatException ignored) {
        }
        return null;
    }
}
