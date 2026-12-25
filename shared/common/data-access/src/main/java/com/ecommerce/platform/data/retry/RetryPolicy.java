package com.ecommerce.platform.data.retry;

import com.ecommerce.platform.data.exception.ExceptionClassifier;

import java.time.Duration;
import java.util.Objects;
import java.util.function.Predicate;

/**
 * Immutable configuration policy for automatic database retries.
 */
public final class RetryPolicy {

    public static final int DEFAULT_MAX_ATTEMPTS = 3;
    public static final Duration DEFAULT_INITIAL_DELAY = Duration.ofMillis(100);
    public static final Duration DEFAULT_MAX_DELAY = Duration.ofSeconds(2);
    public static final double DEFAULT_MULTIPLIER = 2.0;

    public static final RetryPolicy DEFAULT = RetryPolicy.builder().build();
    public static final RetryPolicy DISABLED = RetryPolicy.builder().enabled(false).build();

    private final boolean enabled;
    private final int maxAttempts;
    private final BackoffStrategy backoffStrategy;
    private final Predicate<Throwable> retryPredicate;

    private RetryPolicy(Builder builder) {
        this.enabled = builder.enabled;
        this.maxAttempts = builder.maxAttempts > 0 ? builder.maxAttempts : DEFAULT_MAX_ATTEMPTS;
        this.backoffStrategy = builder.backoffStrategy != null ? builder.backoffStrategy :
                BackoffStrategy.exponential(DEFAULT_INITIAL_DELAY, DEFAULT_MULTIPLIER, DEFAULT_MAX_DELAY);
        this.retryPredicate = builder.retryPredicate != null ? builder.retryPredicate : ExceptionClassifier::isRetryable;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public int getMaxAttempts() {
        return maxAttempts;
    }

    public BackoffStrategy getBackoffStrategy() {
        return backoffStrategy;
    }

    public boolean shouldRetry(Throwable throwable) {
        return retryPredicate.test(throwable);
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private boolean enabled = true;
        private int maxAttempts = DEFAULT_MAX_ATTEMPTS;
        private BackoffStrategy backoffStrategy;
        private Predicate<Throwable> retryPredicate;

        public Builder enabled(boolean enabled) {
            this.enabled = enabled;
            return this;
        }

        public Builder maxAttempts(int maxAttempts) {
            this.maxAttempts = maxAttempts;
            return this;
        }

        public Builder backoffStrategy(BackoffStrategy backoffStrategy) {
            this.backoffStrategy = backoffStrategy;
            return this;
        }

        public Builder retryPredicate(Predicate<Throwable> retryPredicate) {
            this.retryPredicate = retryPredicate;
            return this;
        }

        public RetryPolicy build() {
            return new RetryPolicy(this);
        }
    }
}
