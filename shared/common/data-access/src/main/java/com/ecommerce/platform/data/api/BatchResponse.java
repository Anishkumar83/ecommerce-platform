package com.ecommerce.platform.data.api;

import java.io.Serializable;
import java.util.Arrays;

/**
 * Strongly typed response DTO encapsulating batch execution results and metadata.
 *
 * @param totalModifiedRows Total rows modified across all batch chunks
 * @param batchCounts       Individual statement affected row counts
 * @param executionMetadata Execution and observability metadata
 */
public record BatchResponse(
        long totalModifiedRows,
        int[] batchCounts,
        ExecutionMetadata executionMetadata
) implements Serializable {

    public BatchResponse {
        batchCounts = batchCounts != null ? Arrays.copyOf(batchCounts, batchCounts.length) : new int[0];
    }

    public long getTotalModifiedRows() {
        return totalModifiedRows;
    }

    public long getTotalUpdated() {
        return totalModifiedRows;
    }

    public ExecutionMetadata getExecutionMetadata() {
        return executionMetadata;
    }

    public boolean isSuccess() {
        return true;
    }

    public static BatchResponse of(long totalModifiedRows, int[] batchCounts, ExecutionMetadata metadata) {
        return new BatchResponse(totalModifiedRows, batchCounts, metadata);
    }

    public static BatchResponse empty(ExecutionMetadata metadata) {
        return new BatchResponse(0, new int[0], metadata);
    }

    public int[] getBatchCounts() {
        return Arrays.copyOf(batchCounts, batchCounts.length);
    }
}
