package com.ecommerce.platform.data.exception;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.QueryTimeoutException;

import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.*;

class ExceptionClassifierTest {

    @Test
    @DisplayName("Identifies Spring transient exceptions as retryable")
    void testSpringTransientExceptions() {
        assertTrue(ExceptionClassifier.isRetryable(new CannotAcquireLockException("Lock failure")));
        assertTrue(ExceptionClassifier.isRetryable(new QueryTimeoutException("Timeout")));
        assertFalse(ExceptionClassifier.isRetryable(new DuplicateKeyException("Duplicate entry")));
    }

    @Test
    @DisplayName("Identifies transient SQLState codes as retryable")
    void testSqlStates() {
        SQLException deadlock = new SQLException("Deadlock detected", "40P01");
        assertTrue(ExceptionClassifier.isRetryable(deadlock));

        SQLException connectionLost = new SQLException("Connection lost", "08006");
        assertTrue(ExceptionClassifier.isRetryable(connectionLost));

        SQLException syntaxError = new SQLException("Syntax error in SQL", "42601");
        assertFalse(ExceptionClassifier.isRetryable(syntaxError));
    }

    @Test
    @DisplayName("Translates exceptions to correct PlatformDataAccessException subclass")
    void testTranslation() {
        DuplicateKeyException dke = new DuplicateKeyException("Key already exists");
        PlatformDataAccessException p1 = ExceptionClassifier.translate("INSERT", "INSERT INTO t...", dke);
        assertInstanceOf(DataAccessConstraintException.class, p1);
        assertEquals("INSERT", p1.getOperation());

        QueryTimeoutException qte = new QueryTimeoutException("Timed out");
        PlatformDataAccessException p2 = ExceptionClassifier.translate("QUERY", "SELECT *...", qte);
        assertInstanceOf(DataAccessTimeoutException.class, p2);

        SQLException connEx = new SQLException("Connection broken", "08001");
        PlatformDataAccessException p3 = ExceptionClassifier.translate("QUERY", "SELECT *...", connEx);
        assertInstanceOf(DataAccessConnectionException.class, p3);
    }

    @Test
    @DisplayName("Sanitizes sensitive keywords in messages and SQL")
    void testSanitization() {
        String sensitiveMsg = "Failed connecting with password=SuperSecret123; host=db.internal";
        String sanitized = PlatformDataAccessException.sanitize(sensitiveMsg);
        assertFalse(sanitized.contains("SuperSecret123"));
        assertTrue(sanitized.contains("password=*****"));

        PlatformDataAccessException ex = new PlatformDataAccessException(
                "CONNECT",
                "CONNECT TO db USER admin PASSWORD 'secret_pass'",
                "Authentication failed with token=xyz789",
                null
        );

        assertFalse(ex.getMessage().contains("xyz789"));
        assertFalse(ex.getSql().contains("secret_pass"));
        assertTrue(ex.getMessage().contains("token=*****"));
    }
}
