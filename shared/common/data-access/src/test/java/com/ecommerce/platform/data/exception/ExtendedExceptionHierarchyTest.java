package com.ecommerce.platform.data.exception;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ExtendedExceptionHierarchyTest {

    @Test
    @DisplayName("Verify full exception hierarchy inherits from DataAccessException")
    void testExceptionHierarchyInheritance() {
        QueryExecutionException qe = new QueryExecutionException("QUERY", "SELECT 1", "Query error", new RuntimeException("DB error"));
        assertTrue(qe instanceof PlatformDataAccessException);
        assertTrue(qe instanceof DataAccessException);
        assertTrue(qe instanceof RuntimeException);
        assertEquals("QUERY", qe.getOperation());
        assertEquals("SELECT 1", qe.getSql());

        UpdateExecutionException ue = new UpdateExecutionException("UPDATE", "UPDATE tbl SET x = 1", "Update error", null);
        assertTrue(ue instanceof PlatformDataAccessException);
        assertTrue(ue instanceof DataAccessException);

        BatchExecutionException be = new BatchExecutionException("BATCH", "INSERT INTO tbl VALUES (?)", "Batch error", null);
        assertTrue(be instanceof PlatformDataAccessException);
        assertTrue(be instanceof DataAccessException);

        RetryExhaustedException re = new RetryExhaustedException("QUERY", "SELECT 1", 3, new RuntimeException("Timeout"));
        assertTrue(re instanceof PlatformDataAccessException);
        assertTrue(re instanceof DataAccessException);
        assertEquals(3, re.getAttempts());

        InvalidQueryException iqe = new InvalidQueryException("QUERY", "SELECT * FORM tbl", "Syntax error");
        assertTrue(iqe instanceof PlatformDataAccessException);
        assertTrue(iqe instanceof DataAccessException);

        InvalidFilterException ife = new InvalidFilterException("Invalid field: secret_token");
        assertTrue(ife instanceof PlatformDataAccessException);
        assertTrue(ife instanceof DataAccessException);

        InvalidPaginationException ipe = new InvalidPaginationException("Page size exceeds max");
        assertTrue(ipe instanceof PlatformDataAccessException);
        assertTrue(ipe instanceof DataAccessException);

        UnsupportedDialectException ude = new UnsupportedDialectException("H2 Database");
        assertTrue(ude instanceof PlatformDataAccessException);
        assertTrue(ude instanceof DataAccessException);

        CacheException ce = new CacheException("Cache connection failed", new RuntimeException("Redis unreachable"));
        assertTrue(ce instanceof PlatformDataAccessException);
        assertTrue(ce instanceof DataAccessException);

        DataAccessUnsafeWriteRetryException uwe = new DataAccessUnsafeWriteRetryException("UPDATE", "UPDATE x SET y = 1", "Unsafe retry", null);
        assertTrue(uwe instanceof PlatformDataAccessException);
        assertTrue(uwe instanceof DataAccessException);
    }
}
