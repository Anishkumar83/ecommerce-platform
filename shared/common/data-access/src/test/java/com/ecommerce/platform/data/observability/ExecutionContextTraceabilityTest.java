package com.ecommerce.platform.data.observability;

import com.ecommerce.platform.data.api.ExecutionMetadata;
import com.ecommerce.platform.data.api.ExecutionOptions;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ExecutionContextTraceabilityTest {

    @BeforeEach
    @AfterEach
    void cleanup() {
        DataAccessExecutionContext.clear();
    }

    @Test
    @DisplayName("ExecutionContext auto-generates executionId when not specified")
    void testExecutionIdAutoGeneration() {
        ExecutionContext context = new ExecutionContext("QUERY", "SELECT 1", ExecutionOptions.DEFAULT);
        assertNotNull(context.getExecutionId());
        assertFalse(context.getExecutionId().isBlank());
        assertEquals("QUERY", context.getOperation());
        assertEquals("SQL", context.getOperationType());
    }

    @Test
    @DisplayName("ExecutionContext inherits correlationId from DataAccessExecutionContext thread-local")
    void testInheritsCorrelationIdFromThreadLocal() {
        DataAccessExecutionContext.setCorrelationId("trace-xyz-1234");

        ExecutionContext context = new ExecutionContext("UPDATE", "UPDATE tbl SET val = 1", ExecutionOptions.DEFAULT);
        assertEquals("trace-xyz-1234", context.getCorrelationId());
        assertEquals("trace-xyz-1234", DataAccessExecutionContext.getCorrelationId());
    }

    @Test
    @DisplayName("Explicit correlationId in ExecutionContext takes precedence over thread-local")
    void testExplicitCorrelationIdOverridesThreadLocal() {
        DataAccessExecutionContext.setCorrelationId("thread-local-id");

        ExecutionContext context = new ExecutionContext(
                "custom-exec-id",
                "explicit-corr-id",
                "SELECT",
                "SELECT * FROM items",
                ExecutionOptions.DEFAULT
        );

        assertEquals("custom-exec-id", context.getExecutionId());
        assertEquals("explicit-corr-id", context.getCorrelationId());
    }

    @Test
    @DisplayName("Converting ExecutionContext to ExecutionMetadata preserves correlation and timing details")
    void testConvertToExecutionMetadata() {
        ExecutionContext context = new ExecutionContext(
                "exec-777",
                "corr-888",
                "BATCH",
                "INSERT INTO items VALUES (?)",
                ExecutionOptions.DEFAULT
        );

        ExecutionMetadata metaSuccess = context.toMetadata(true, 42L);
        assertEquals("exec-777", metaSuccess.getExecutionId());
        assertEquals("corr-888", metaSuccess.getCorrelationId());
        assertEquals("SQL", metaSuccess.getOperation());
        assertTrue(metaSuccess.isSuccess());
        assertEquals(42L, metaSuccess.getAffectedRows());
        assertNotNull(metaSuccess.getDuration());
        assertNotNull(metaSuccess.getTimestamp());

        ExecutionMetadata metaFailure = context.toMetadata(false);
        assertEquals(0L, metaFailure.getAffectedRows());
    }

    @Test
    @DisplayName("DataAccessExecutionContext clear properly resets thread-local state")
    void testThreadLocalCleanup() {
        DataAccessExecutionContext.setCorrelationId("corr-to-be-cleared");
        assertNotNull(DataAccessExecutionContext.getCorrelationId());

        DataAccessExecutionContext.clear();
        assertNull(DataAccessExecutionContext.getCorrelationId());
    }
}
