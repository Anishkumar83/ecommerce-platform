package com.ecommerce.platform.data.observability;

import java.time.Duration;

/**
 * Summary metrics of a completed database operation.
 */
public record ExecutionResult(
        int affectedRows,
        int resultSize,
        Duration duration,
        boolean success
) {
    public static ExecutionResult ofQuery(int resultSize, Duration duration) {
        return new ExecutionResult(0, resultSize, duration, true);
    }

    public static ExecutionResult ofUpdate(int affectedRows, Duration duration) {
        return new ExecutionResult(affectedRows, 0, duration, true);
    }

    public static ExecutionResult ofBatch(int totalAffectedRows, int batchCount, Duration duration) {
        return new ExecutionResult(totalAffectedRows, batchCount, duration, true);
    }

    public static ExecutionResult ofFailure(Duration duration) {
        return new ExecutionResult(0, 0, duration, false);
    }
}
