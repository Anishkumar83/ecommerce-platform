package com.ecommerce.platform.workflow.engine.failure;

/**
 * Categorizes system task and external service integration failures.
 */
public enum FailureCategory {
    BUSINESS_FAILURE,
    VALIDATION_FAILURE,
    AUTH_FAILURE,
    TRANSIENT_TECHNICAL,
    PERMANENT_TECHNICAL,
    UNKNOWN;

    /**
     * Determines whether failures in this category are eligible for automatic retry.
     */
    public boolean isRetryable() {
        return this == TRANSIENT_TECHNICAL;
    }
}
