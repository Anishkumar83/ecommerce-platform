package com.ecommerce.platform.workflow.engine.retry;

/**
 * Strategy interface to pause execution between retry attempts.
 * Allows decoupling time-based delay from system task execution and unit testing.
 */
@FunctionalInterface
public interface BackoffDelayer {
    void delay(long delayMs) throws InterruptedException;
}
