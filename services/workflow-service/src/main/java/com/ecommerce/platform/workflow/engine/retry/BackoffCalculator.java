package com.ecommerce.platform.workflow.engine.retry;

import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;

import java.util.concurrent.ThreadLocalRandom;
import java.util.function.DoubleSupplier;

/**
 * Calculates backoff delay based on strategy, attempt count, initial interval, multiplier, max interval, and jitter.
 */
@Slf4j
@Setter
public class BackoffCalculator {

    public static final String STRATEGY_FIXED = "FIXED";
    public static final String STRATEGY_EXPONENTIAL = "EXPONENTIAL_BACKOFF";
    public static final String STRATEGY_LINEAR = "LINEAR_BACKOFF";
    public static final String STRATEGY_IMMEDIATE = "IMMEDIATE";

    private DoubleSupplier jitterSupplier = () -> ThreadLocalRandom.current().nextDouble();

    public long calculateDelay(RetryPolicyConfig config, int attemptNumber) {
        if (config == null || Boolean.FALSE.equals(config.getEnabled())) {
            return 0L;
        }

        String strategy = config.getStrategy() != null && !config.getStrategy().isBlank()
                ? config.getStrategy().toUpperCase()
                : STRATEGY_EXPONENTIAL;

        long initialIntervalMs = config.getInitialIntervalMs() > 0 ? config.getInitialIntervalMs() : 1000L;
        double multiplier = config.getMultiplier() >= 1.0 ? config.getMultiplier() : 2.0;
        long maxIntervalMs = config.getMaxIntervalMs() > 0 ? config.getMaxIntervalMs() : Long.MAX_VALUE;

        long calculatedDelay;
        switch (strategy) {
            case STRATEGY_FIXED -> calculatedDelay = initialIntervalMs;
            case STRATEGY_LINEAR -> calculatedDelay = initialIntervalMs * attemptNumber;
            case STRATEGY_IMMEDIATE -> calculatedDelay = 0L;
            case STRATEGY_EXPONENTIAL -> {
                // Attempt 1 fails -> delay based on 1st retry: initialIntervalMs * multiplier^(0) = initialIntervalMs
                // Attempt 2 fails -> delay based on 2nd retry: initialIntervalMs * multiplier^(1)
                double factor = Math.pow(multiplier, Math.max(0, attemptNumber - 1));
                double delayDouble = initialIntervalMs * factor;
                calculatedDelay = delayDouble > Long.MAX_VALUE ? Long.MAX_VALUE : (long) delayDouble;
            }
            default -> {
                log.warn("Unknown retry strategy '{}', defaulting to EXPONENTIAL_BACKOFF", strategy);
                double factor = Math.pow(multiplier, Math.max(0, attemptNumber - 1));
                calculatedDelay = (long) (initialIntervalMs * factor);
            }
        }

        // Enforce maximum interval bound
        if (calculatedDelay > maxIntervalMs) {
            calculatedDelay = maxIntervalMs;
        }

        // Apply Jitter if enabled: spreads delay between 50% and 100% of calculatedDelay
        if (Boolean.TRUE.equals(config.getJitter()) && calculatedDelay > 0) {
            double rnd = jitterSupplier.getAsDouble();
            long base = calculatedDelay / 2;
            calculatedDelay = base + (long) (base * rnd);
        }

        return Math.max(0L, calculatedDelay);
    }
}
