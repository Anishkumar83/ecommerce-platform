package com.ecommerce.platform.data.retry;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.exception.DataAccessConstraintException;
import com.ecommerce.platform.data.exception.DataAccessRetryExhaustedException;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.observability.ExecutionContext;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DuplicateKeyException;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class RetryExecutorTest {

    static class RetryTrackingListener implements DataAccessListener {
        final List<Integer> retryAttempts = new ArrayList<>();

        @Override
        public void onRetry(ExecutionContext context, int attempt, Throwable lastError) {
            retryAttempts.add(attempt);
        }
    }

    @Test
    @DisplayName("Succeeds on first attempt without retrying")
    void testSuccessFirstAttempt() {
        RetryPolicy policy = RetryPolicy.builder().maxAttempts(3).build();
        RetryTrackingListener listener = new RetryTrackingListener();
        RetryExecutor executor = new RetryExecutor(policy, listener);

        String result = executor.execute("QUERY", "SELECT 1", ExecutionOptions.DEFAULT, () -> "OK");
        assertEquals("OK", result);
        assertTrue(listener.retryAttempts.isEmpty());
    }

    @Test
    @DisplayName("Succeeds after transient failure on second attempt")
    void testSuccessAfterRetry() {
        RetryPolicy policy = RetryPolicy.builder()
                .maxAttempts(3)
                .backoffStrategy(BackoffStrategy.fixed(Duration.ofMillis(10)))
                .build();
        RetryTrackingListener listener = new RetryTrackingListener();
        RetryExecutor executor = new RetryExecutor(policy, listener);

        AtomicInteger counter = new AtomicInteger(0);
        String result = executor.execute("QUERY", "SELECT 1", ExecutionOptions.DEFAULT, () -> {
            if (counter.incrementAndGet() == 1) {
                throw new CannotAcquireLockException("Lock busy");
            }
            return "SUCCESS";
        });

        assertEquals("SUCCESS", result);
        assertEquals(2, counter.get());
        assertEquals(List.of(1), listener.retryAttempts);
    }

    @Test
    @DisplayName("Exhausts max attempts and throws DataAccessRetryExhaustedException")
    void testRetryExhaustion() {
        RetryPolicy policy = RetryPolicy.builder()
                .maxAttempts(3)
                .backoffStrategy(BackoffStrategy.fixed(Duration.ofMillis(5)))
                .build();
        RetryTrackingListener listener = new RetryTrackingListener();
        RetryExecutor executor = new RetryExecutor(policy, listener);

        AtomicInteger counter = new AtomicInteger(0);
        DataAccessRetryExhaustedException ex = assertThrows(DataAccessRetryExhaustedException.class, () ->
                executor.execute("QUERY", "SELECT 1", ExecutionOptions.DEFAULT, () -> {
                    counter.incrementAndGet();
                    throw new CannotAcquireLockException("Lock persistent failure");
                }));

        assertEquals(3, counter.get());
        assertEquals(2, listener.retryAttempts.size());
        assertEquals(3, ex.getAttempts());
        assertInstanceOf(CannotAcquireLockException.class, ex.getCause());
    }

    @Test
    @DisplayName("Non-retryable exception fails immediately on first attempt")
    void testNonRetryableFailsImmediately() {
        RetryPolicy policy = RetryPolicy.builder().maxAttempts(3).build();
        RetryTrackingListener listener = new RetryTrackingListener();
        RetryExecutor executor = new RetryExecutor(policy, listener);

        AtomicInteger counter = new AtomicInteger(0);
        assertThrows(DataAccessConstraintException.class, () ->
                executor.execute("QUERY", "SELECT 1", ExecutionOptions.DEFAULT, () -> {
                    counter.incrementAndGet();
                    throw new DuplicateKeyException("Duplicate key error");
                }));

        assertEquals(1, counter.get());
        assertTrue(listener.retryAttempts.isEmpty());
    }

    @Test
    @DisplayName("Unsafe write operation fails immediately without retry unless allowWriteRetry is true")
    void testUnsafeWriteNotRetriedByDefault() {
        RetryPolicy policy = RetryPolicy.builder().maxAttempts(3).build();
        RetryTrackingListener listener = new RetryTrackingListener();
        RetryExecutor executor = new RetryExecutor(policy, listener);

        AtomicInteger counter = new AtomicInteger(0);
        assertThrows(Exception.class, () ->
                executor.execute("UPDATE", "UPDATE balance...", ExecutionOptions.DEFAULT, () -> {
                    counter.incrementAndGet();
                    throw new CannotAcquireLockException("Transient lock conflict");
                }));

        assertEquals(1, counter.get());
        assertTrue(listener.retryAttempts.isEmpty());
    }

    @Test
    @DisplayName("Write operation with allowWriteRetry retries transient failure")
    void testWriteOperationWithExplicitRetryAllowed() {
        RetryPolicy policy = RetryPolicy.builder()
                .maxAttempts(3)
                .backoffStrategy(BackoffStrategy.fixed(Duration.ofMillis(5)))
                .build();
        RetryTrackingListener listener = new RetryTrackingListener();
        RetryExecutor executor = new RetryExecutor(policy, listener);

        ExecutionOptions options = ExecutionOptions.builder().allowWriteRetry(true).build();
        AtomicInteger counter = new AtomicInteger(0);

        String res = executor.execute("UPDATE", "UPDATE idempotent_table...", options, () -> {
            if (counter.incrementAndGet() < 2) {
                throw new CannotAcquireLockException("Deadlock");
            }
            return "UPDATED";
        });

        assertEquals("UPDATED", res);
        assertEquals(2, counter.get());
        assertEquals(1, listener.retryAttempts.size());
    }

    @Test
    @DisplayName("Backoff strategies calculate delays accurately")
    void testBackoffCalculations() {
        BackoffStrategy fixed = BackoffStrategy.fixed(Duration.ofMillis(100));
        assertEquals(Duration.ofMillis(100), fixed.calculateDelay(1));
        assertEquals(Duration.ofMillis(100), fixed.calculateDelay(5));

        BackoffStrategy exp = BackoffStrategy.exponential(Duration.ofMillis(50), 2.0, Duration.ofMillis(400));
        assertEquals(Duration.ofMillis(50), exp.calculateDelay(1));
        assertEquals(Duration.ofMillis(100), exp.calculateDelay(2));
        assertEquals(Duration.ofMillis(200), exp.calculateDelay(3));
        assertEquals(Duration.ofMillis(400), exp.calculateDelay(4));
        assertEquals(Duration.ofMillis(400), exp.calculateDelay(10)); // Capped at max delay
    }
}
