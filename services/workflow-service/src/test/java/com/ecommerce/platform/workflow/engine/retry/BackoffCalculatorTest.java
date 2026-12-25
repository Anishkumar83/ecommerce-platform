package com.ecommerce.platform.workflow.engine.retry;

import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("BackoffCalculator Tests")
class BackoffCalculatorTest {

    private BackoffCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new BackoffCalculator();
    }

    @Test
    @DisplayName("Should return 0 ms when retry policy is disabled or null")
    void testDisabledPolicyReturnsZero() {
        assertEquals(0L, calculator.calculateDelay(null, 1));

        RetryPolicyConfig disabled = RetryPolicyConfig.builder().enabled(false).build();
        assertEquals(0L, calculator.calculateDelay(disabled, 1));
    }

    @Test
    @DisplayName("Should return fixed interval regardless of attempt count for FIXED strategy")
    void testFixedStrategy() {
        RetryPolicyConfig config = RetryPolicyConfig.builder()
                .enabled(true)
                .strategy(BackoffCalculator.STRATEGY_FIXED)
                .initialIntervalMs(1500L)
                .build();

        assertEquals(1500L, calculator.calculateDelay(config, 1));
        assertEquals(1500L, calculator.calculateDelay(config, 2));
        assertEquals(1500L, calculator.calculateDelay(config, 5));
    }

    @Test
    @DisplayName("Should return 0 ms for IMMEDIATE strategy")
    void testImmediateStrategy() {
        RetryPolicyConfig config = RetryPolicyConfig.builder()
                .enabled(true)
                .strategy(BackoffCalculator.STRATEGY_IMMEDIATE)
                .initialIntervalMs(1000L)
                .build();

        assertEquals(0L, calculator.calculateDelay(config, 1));
        assertEquals(0L, calculator.calculateDelay(config, 2));
    }

    @Test
    @DisplayName("Should calculate linear delay for LINEAR_BACKOFF strategy")
    void testLinearStrategy() {
        RetryPolicyConfig config = RetryPolicyConfig.builder()
                .enabled(true)
                .strategy(BackoffCalculator.STRATEGY_LINEAR)
                .initialIntervalMs(1000L)
                .build();

        assertEquals(1000L, calculator.calculateDelay(config, 1));
        assertEquals(2000L, calculator.calculateDelay(config, 2));
        assertEquals(3000L, calculator.calculateDelay(config, 3));
    }

    @Test
    @DisplayName("Should calculate exponential delay for EXPONENTIAL_BACKOFF strategy")
    void testExponentialStrategy() {
        RetryPolicyConfig config = RetryPolicyConfig.builder()
                .enabled(true)
                .strategy(BackoffCalculator.STRATEGY_EXPONENTIAL)
                .initialIntervalMs(1000L)
                .multiplier(2.0)
                .build();

        // Attempt 1 fails -> delay before attempt 2 = 1000 * 2^0 = 1000
        assertEquals(1000L, calculator.calculateDelay(config, 1));
        // Attempt 2 fails -> delay before attempt 3 = 1000 * 2^1 = 2000
        assertEquals(2000L, calculator.calculateDelay(config, 2));
        // Attempt 3 fails -> delay before attempt 4 = 1000 * 2^2 = 4000
        assertEquals(4000L, calculator.calculateDelay(config, 3));
    }

    @Test
    @DisplayName("Should enforce maxIntervalMs ceiling on exponential backoff")
    void testMaxIntervalCeiling() {
        RetryPolicyConfig config = RetryPolicyConfig.builder()
                .enabled(true)
                .strategy(BackoffCalculator.STRATEGY_EXPONENTIAL)
                .initialIntervalMs(1000L)
                .multiplier(3.0)
                .maxIntervalMs(5000L)
                .build();

        assertEquals(1000L, calculator.calculateDelay(config, 1)); // 1000
        assertEquals(3000L, calculator.calculateDelay(config, 2)); // 3000
        assertEquals(5000L, calculator.calculateDelay(config, 3)); // 9000 capped to 5000
        assertEquals(5000L, calculator.calculateDelay(config, 4)); // 27000 capped to 5000
    }

    @Test
    @DisplayName("Should apply jitter within 50% to 100% range when enabled")
    void testJitterApplied() {
        RetryPolicyConfig config = RetryPolicyConfig.builder()
                .enabled(true)
                .strategy(BackoffCalculator.STRATEGY_FIXED)
                .initialIntervalMs(2000L)
                .jitter(true)
                .build();

        // Test with minimum jitter random (0.0) -> 50% = 1000
        calculator.setJitterSupplier(() -> 0.0);
        assertEquals(1000L, calculator.calculateDelay(config, 1));

        // Test with maximum jitter random (1.0) -> 100% = 2000
        calculator.setJitterSupplier(() -> 1.0);
        assertEquals(2000L, calculator.calculateDelay(config, 1));

        // Test with midpoint jitter random (0.5) -> 1500
        calculator.setJitterSupplier(() -> 0.5);
        assertEquals(1500L, calculator.calculateDelay(config, 1));
    }
}
