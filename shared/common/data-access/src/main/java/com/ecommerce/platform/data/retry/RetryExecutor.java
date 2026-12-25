package com.ecommerce.platform.data.retry;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.exception.DataAccessConnectionException;
import com.ecommerce.platform.data.exception.DataAccessRetryExhaustedException;
import com.ecommerce.platform.data.exception.DataAccessUnsafeWriteRetryException;
import com.ecommerce.platform.data.exception.ExceptionClassifier;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.observability.ExecutionContext;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;

import java.time.Duration;
import java.util.Objects;
import java.util.Set;
import java.util.function.Supplier;

/**
 * Production retry coordinator that enforces write safety, backoff pacing,
 * classification, structured production logging, and failure translation.
 */
@Slf4j
public class RetryExecutor {

    private static final Set<String> WRITE_OPERATIONS = Set.of("UPDATE", "BATCH", "INSERT", "DELETE");

    @Getter
    private final RetryPolicy policy;
    private final DataAccessListener listener;

    public RetryExecutor(RetryPolicy policy, DataAccessListener listener) {
        this.policy = policy != null ? policy : RetryPolicy.DEFAULT;
        this.listener = listener != null ? listener : new DataAccessListener() {};
    }

    public <T> T execute(String operation, String sql, ExecutionOptions options, Supplier<T> action) {
        Objects.requireNonNull(operation, "Operation must not be null");
        Objects.requireNonNull(action, "Action must not be null");

        ExecutionOptions effectiveOptions = options != null ? options : ExecutionOptions.DEFAULT;

        // Check if write operation is forbidden from retrying
        boolean isWrite = WRITE_OPERATIONS.contains(operation.toUpperCase()) && !effectiveOptions.isReadOnly();
        if (isWrite && !effectiveOptions.isAllowWriteRetry()) {
            try {
                return action.get();
            } catch (Throwable t) {
                if (policy.shouldRetry(t)) {
                    log.warn("Write operation encountered retryable exception but retries are disallowed for safety. operation={}", operation);
                    throw new DataAccessUnsafeWriteRetryException(operation, sql, "Cannot retry unsafe write operation without explicit allowWriteRetry", t);
                }
                throw ExceptionClassifier.translate(operation, sql, t);
            }
        }

        if (!policy.isEnabled()) {
            try {
                return action.get();
            } catch (Throwable t) {
                throw ExceptionClassifier.translate(operation, sql, t);
            }
        }

        int attempt = 1;
        while (true) {
            try {
                return action.get();
            } catch (Throwable ex) {
                // If not classified as retryable, fail immediately
                if (!policy.shouldRetry(ex)) {
                    throw ExceptionClassifier.translate(operation, sql, ex);
                }

                if (attempt >= policy.getMaxAttempts()) {
                    log.error("Data access retry exhausted. operation={}, attempts={}, maxAttempts={}",
                            operation, attempt, policy.getMaxAttempts());
                    throw new DataAccessRetryExhaustedException(operation, sql, attempt, ex);
                }

                Duration delay = policy.getBackoffStrategy().calculateDelay(attempt);
                log.warn("Retrying data access operation. operation={}, attempt={}, maxAttempts={}",
                        operation, attempt, policy.getMaxAttempts());

                ExecutionContext context = new ExecutionContext(operation, sql, effectiveOptions);
                listener.onRetry(context, attempt, ex);

                try {
                    Thread.sleep(delay.toMillis());
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw new DataAccessConnectionException(operation, sql, "Retry sleep interrupted", ie);
                }

                attempt++;
            }
        }
    }

    public <T> T execute(Supplier<T> action, ExecutionOptions options, String operationName) {
        return execute(operationName, null, options, action);
    }
}
