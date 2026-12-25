package com.ecommerce.platform.data.observability;

import com.ecommerce.platform.data.api.ExecutionOptions;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class StructuredLoggingTest {

    @Test
    @DisplayName("LoggingDataAccessListener executes all lifecycle events gracefully")
    void testLoggingLifecycleEvents() {
        LoggingDataAccessListener listenerWithSql = new LoggingDataAccessListener(true);
        LoggingDataAccessListener listenerWithoutSql = new LoggingDataAccessListener(false);

        ExecutionContext context = new ExecutionContext(
                "exec-1234",
                "corr-5678",
                "QUERY",
                "SELECT * FROM accounts WHERE password_hash = 'secret123'",
                ExecutionOptions.DEFAULT
        );

        // Before execute
        assertDoesNotThrow(() -> listenerWithSql.beforeExecute(context));
        assertDoesNotThrow(() -> listenerWithoutSql.beforeExecute(context));

        // After execute (normal query)
        ExecutionResult normalResult = ExecutionResult.ofQuery(10, Duration.ofMillis(25));
        assertDoesNotThrow(() -> listenerWithSql.afterExecute(context, normalResult));

        // After execute (slow query > 1000ms)
        ExecutionResult slowResult = ExecutionResult.ofQuery(1000, Duration.ofMillis(2500));
        assertDoesNotThrow(() -> listenerWithSql.afterExecute(context, slowResult));

        // On retry
        assertDoesNotThrow(() -> listenerWithSql.onRetry(context, 1, new RuntimeException("Transient connection reset")));

        // On error
        assertDoesNotThrow(() -> listenerWithSql.onError(context, new RuntimeException("Deadlock detected")));
    }
}
