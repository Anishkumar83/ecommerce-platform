package com.ecommerce.platform.data.retry;

import java.time.Duration;
import java.util.Objects;

/**
 * Fixed backoff strategy with constant delay between attempts.
 */
public record FixedBackoffStrategy(Duration delay) implements BackoffStrategy {

    public FixedBackoffStrategy {
        Objects.requireNonNull(delay, "Delay must not be null");
        if (delay.isNegative()) {
            throw new IllegalArgumentException("Delay must not be negative");
        }
    }

    @Override
    public Duration calculateDelay(int attempt) {
        return delay;
    }
}
