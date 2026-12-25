package com.ecommerce.platform.workflow.engine.failure;

import com.ecommerce.platform.workflow.dto.response.TaskExecutionResult;
import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("FailureClassifier Tests")
class FailureClassifierTest {

    private FailureClassifier classifier;

    @BeforeEach
    void setUp() {
        classifier = new FailureClassifier();
    }

    @Test
    @DisplayName("Should categorize HTTP 400 as VALIDATION_FAILURE (non-retryable)")
    void testHttpStatus400() {
        TaskExecutionResult result = TaskExecutionResult.failure("HTTP_400", "Bad Request: Missing panNumber", false, 50);
        FailureCategory category = classifier.classify(result, null);

        assertEquals(FailureCategory.VALIDATION_FAILURE, category);
        assertFalse(category.isRetryable());
    }

    @Test
    @DisplayName("Should categorize HTTP 401 and 403 as AUTH_FAILURE (non-retryable)")
    void testHttpStatus401And403() {
        TaskExecutionResult r401 = TaskExecutionResult.failure("HTTP_401", "Unauthorized", false, 50);
        TaskExecutionResult r403 = TaskExecutionResult.failure("HTTP_403", "Forbidden", false, 50);

        assertEquals(FailureCategory.AUTH_FAILURE, classifier.classify(r401, null));
        assertEquals(FailureCategory.AUTH_FAILURE, classifier.classify(r403, null));
        assertFalse(FailureCategory.AUTH_FAILURE.isRetryable());
    }

    @Test
    @DisplayName("Should categorize HTTP 404 and 405 as PERMANENT_TECHNICAL (non-retryable)")
    void testHttpStatus404And405() {
        TaskExecutionResult r404 = TaskExecutionResult.failure("HTTP_404", "Not Found", false, 50);
        TaskExecutionResult r405 = TaskExecutionResult.failure("HTTP_405", "Method Not Allowed", false, 50);

        assertEquals(FailureCategory.PERMANENT_TECHNICAL, classifier.classify(r404, null));
        assertEquals(FailureCategory.PERMANENT_TECHNICAL, classifier.classify(r405, null));
        assertFalse(FailureCategory.PERMANENT_TECHNICAL.isRetryable());
    }

    @Test
    @DisplayName("Should categorize HTTP 422 as BUSINESS_FAILURE (non-retryable)")
    void testHttpStatus422() {
        TaskExecutionResult result = TaskExecutionResult.failure("HTTP_422", "Unprocessable Entity: KYC document rejected", false, 50);
        FailureCategory category = classifier.classify(result, null);

        assertEquals(FailureCategory.BUSINESS_FAILURE, category);
        assertFalse(category.isRetryable());
    }

    @Test
    @DisplayName("Should categorize HTTP 408, 429, 500, 502, 503, 504 as TRANSIENT_TECHNICAL (retryable)")
    void testTransientHttpStatusCodes() {
        List<String> codes = List.of("HTTP_408", "HTTP_429", "HTTP_500", "HTTP_502", "HTTP_503", "HTTP_504");
        for (String code : codes) {
            TaskExecutionResult result = TaskExecutionResult.failure(code, "Server error", true, 100);
            FailureCategory category = classifier.classify(result, null);
            assertEquals(FailureCategory.TRANSIENT_TECHNICAL, category, "Failed for code: " + code);
            assertTrue(category.isRetryable());
        }
    }

    @Test
    @DisplayName("Should categorize network timeouts and connection errors as TRANSIENT_TECHNICAL (retryable)")
    void testNetworkErrors() {
        List<String> networkCodes = List.of("CONNECT_ERROR", "TIMEOUT", "SOCKET_TIMEOUT", "SERVICE_UNAVAILABLE");
        for (String code : networkCodes) {
            TaskExecutionResult result = TaskExecutionResult.failure(code, "Network failure", true, 200);
            FailureCategory category = classifier.classify(result, null);
            assertEquals(FailureCategory.TRANSIENT_TECHNICAL, category);
            assertTrue(category.isRetryable());
        }
    }

    @Test
    @DisplayName("Should categorize business rejection codes as BUSINESS_FAILURE")
    void testBusinessRejectionCodes() {
        List<String> bizCodes = List.of("KYC_REJECTED", "PAN_INVALID", "BUSINESS_RULE_VIOLATION", "NOT_ELIGIBLE");
        for (String code : bizCodes) {
            TaskExecutionResult result = TaskExecutionResult.failure(code, "Entity check failed", false, 50);
            FailureCategory category = classifier.classify(result, null);
            assertEquals(FailureCategory.BUSINESS_FAILURE, category);
            assertFalse(category.isRetryable());
        }
    }

    @Test
    @DisplayName("Should enforce nonRetryableErrorCodes over HTTP 500 (fail-fast override)")
    void testNonRetryableErrorCodesOverride() {
        RetryPolicyConfig retryPolicy = RetryPolicyConfig.builder()
                .enabled(true)
                .maxAttempts(3)
                .nonRetryableErrorCodes(List.of("HTTP_500", "CRITICAL_PAYMENT_FAILED"))
                .build();

        TaskExecutionResult result = TaskExecutionResult.failure("HTTP_500", "Internal Server Error", true, 100);
        FailureCategory category = classifier.classify(result, retryPolicy);

        // Explicitly in nonRetryableErrorCodes -> must NOT be retryable
        assertFalse(category.isRetryable());
    }

    @Test
    @DisplayName("Should categorize explicit retryableErrorCodes as TRANSIENT_TECHNICAL")
    void testRetryableErrorCodesConfiguration() {
        RetryPolicyConfig retryPolicy = RetryPolicyConfig.builder()
                .enabled(true)
                .maxAttempts(3)
                .retryableErrorCodes(List.of("RATE_LIMITED", "GATEWAY_TIMEOUT_CUSTOM"))
                .build();

        TaskExecutionResult result = TaskExecutionResult.failure("RATE_LIMITED", "Exceeded quota", false, 100);
        FailureCategory category = classifier.classify(result, retryPolicy);

        assertEquals(FailureCategory.TRANSIENT_TECHNICAL, category);
        assertTrue(category.isRetryable());
    }

    @Test
    @DisplayName("Should return UNKNOWN for null result")
    void testNullResult() {
        assertEquals(FailureCategory.UNKNOWN, classifier.classify(null, null));
    }
}
