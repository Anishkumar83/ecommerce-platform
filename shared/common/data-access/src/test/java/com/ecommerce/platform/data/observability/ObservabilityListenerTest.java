package com.ecommerce.platform.data.observability;

import com.ecommerce.platform.data.api.ExecutionOptions;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class ObservabilityListenerTest {

    @Test
    @DisplayName("CompositeDataAccessListener safely handles faulty listener without throwing")
    void testCompositeFaultTolerance() {
        AtomicBoolean healthyListenerCalled = new AtomicBoolean(false);

        DataAccessListener faultyListener = new DataAccessListener() {
            @Override
            public void beforeExecute(ExecutionContext context) {
                throw new RuntimeException("Metrics service outage");
            }
        };

        DataAccessListener healthyListener = new DataAccessListener() {
            @Override
            public void beforeExecute(ExecutionContext context) {
                healthyListenerCalled.set(true);
            }
        };

        CompositeDataAccessListener composite = new CompositeDataAccessListener(List.of(faultyListener, healthyListener));
        ExecutionContext context = new ExecutionContext("QUERY", "SELECT 1", ExecutionOptions.DEFAULT);

        // Does not throw despite faultyListener failing
        assertDoesNotThrow(() -> composite.beforeExecute(context));
        assertTrue(healthyListenerCalled.get());
    }

    @Test
    @DisplayName("ExecutionContext tracks operation, startTime, and attributes")
    void testExecutionContext() {
        ExecutionOptions options = ExecutionOptions.builder()
                .attribute("traceId", "trace-abc-123")
                .build();

        ExecutionContext context = new ExecutionContext("UPDATE", "UPDATE tbl SET x=1", options);
        assertEquals("UPDATE", context.getOperation());
        assertEquals("UPDATE tbl SET x=1", context.getSql());
        assertTrue(context.getStartTimeNanos() > 0);
        assertEquals("trace-abc-123", context.getAttributes().get("traceId"));

        context.setAttribute("customStatus", "OK");
        assertEquals("OK", context.getAttributes().get("customStatus"));
    }

    @Test
    @DisplayName("LoggingDataAccessListener executes lifecycle callbacks without error")
    void testLoggingListener() {
        LoggingDataAccessListener listener = new LoggingDataAccessListener(true);
        ExecutionContext context = new ExecutionContext("QUERY", "SELECT * FROM users WHERE password = 'secret'", ExecutionOptions.DEFAULT);

        assertDoesNotThrow(() -> listener.beforeExecute(context));
        assertDoesNotThrow(() -> listener.afterExecute(context, ExecutionResult.ofQuery(1, Duration.ofMillis(12))));
        assertDoesNotThrow(() -> listener.onRetry(context, 1, new RuntimeException("Deadlock")));
        assertDoesNotThrow(() -> listener.onError(context, new RuntimeException("Failed query with token=secretToken123")));
    }
}
