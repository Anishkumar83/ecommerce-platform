package com.ecommerce.platform.data.retry;

import java.time.Duration;
import java.util.Objects;

/**
 * Exponential backoff strategy with multiplier and maximum delay ceiling.
 */
public record ExponentialBackoffStrategy(Duration initialDelay, double multiplier, Duration maxDelay) implements BackoffStrategy {

    public ExponentialBackoffStrategy {
        Objects.requireNonNull(initialDelay, "Initial delay must not be null");
        Objects.requireNonNull(maxDelay, "Max delay must not be null");
        if (initialDelay.isNegative() || initialDelay.isZero()) {
            throw new IllegalArgumentException("Initial delay must be positive");
        }
        if (multiplier < 1.0) {
            throw new IllegalArgumentException("Multiplier must be >= 1.0");
        }
        if (maxDelay.compareTo(initialDelay) < 0) {
            throw new IllegalArgumentException("Max delay must be >= initial delay");
        }
    }

    @Override
    public Duration calculateDelay(int attempt) {
        if (attempt <= 1) {
            return initialDelay;
        }
        double factor = Math.pow(multiplier, attempt - 1);
        long millis = Math.round(initialDelay.toMillis() * factor);
        Duration computed = Duration.ofMillis(millis);
        return computed.compareTo(maxDelay) > 0 ? maxDelay : computed;
    }
}
