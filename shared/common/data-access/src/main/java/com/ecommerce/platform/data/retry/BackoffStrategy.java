package com.ecommerce.platform.data.retry;

import java.time.Duration;

/**
 * Strategy for computing backoff intervals between retry attempts.
 */
@FunctionalInterface
public interface BackoffStrategy {

    /**
     * Calculates the backoff duration for the given attempt.
     *
     * @param attempt 1-indexed attempt number
     * @return Duration to wait before attempting again
     */
    Duration calculateDelay(int attempt);

    static BackoffStrategy fixed(Duration delay) {
        return new FixedBackoffStrategy(delay);
    }

    static BackoffStrategy exponential(Duration initialDelay, double multiplier, Duration maxDelay) {
        return new ExponentialBackoffStrategy(initialDelay, multiplier, maxDelay);
    }
}
