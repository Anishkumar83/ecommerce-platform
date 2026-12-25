package com.ecommerce.platform.data.observability;

/**
 * SPI / lifecycle callback interface for tracking execution metrics, logs, tracing, and alerts.
 */
public interface DataAccessListener {

    default void beforeExecute(ExecutionContext context) {
    }

    default void afterExecute(ExecutionContext context, ExecutionResult result) {
    }

    default void onError(ExecutionContext context, Throwable throwable) {
    }

    default void onRetry(ExecutionContext context, int attempt, Throwable lastError) {
    }
}
