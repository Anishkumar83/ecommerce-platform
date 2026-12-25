package com.ecommerce.platform.data.api;

import java.util.Arrays;

/**
 * Result of a batch update or insert operation.
 */
public final class BatchResult {

    private final int totalAffectedRows;
    private final int[] batchAffectedRows;

    public BatchResult(int[] batchAffectedRows) {
        this.batchAffectedRows = batchAffectedRows != null ? batchAffectedRows.clone() : new int[0];
        int sum = 0;
        for (int affected : this.batchAffectedRows) {
            if (affected > 0) {
                sum += affected;
            }
        }
        this.totalAffectedRows = sum;
    }

    public int getTotalAffectedRows() {
        return totalAffectedRows;
    }

    public int[] getBatchAffectedRows() {
        return batchAffectedRows.clone();
    }

    @Override
    public String toString() {
        return "BatchResult{" +
                "totalAffectedRows=" + totalAffectedRows +
                ", batchCount=" + batchAffectedRows.length +
                '}';
    }
}
