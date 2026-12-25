package com.ecommerce.platform.data.exception;

import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.IncorrectResultSizeDataAccessException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.dao.TransientDataAccessException;

import java.sql.SQLException;
import java.util.Set;

/**
 * Classifies exceptions thrown during database execution into structured platform exceptions
 * and evaluates retryability according to transient error signatures.
 */
public final class ExceptionClassifier {

    private static final Set<String> RETRYABLE_SQL_STATES = Set.of(
            "40001", // Serialization failure / Deadlock
            "40P01", // Deadlock detected (PostgreSQL)
            "08001", // Unable to connect to database
            "08003", // Connection does not exist
            "08004", // Database rejected connection
            "08006", // Connection failure
            "08007", // Connection failure during transaction
            "08S01", // Communication link failure (MySQL)
            "55P03", // Lock not available (PostgreSQL)
            "57P01", // Admin shutdown
            "57P02", // Crash shutdown
            "57P03"  // Cannot connect now
    );

    private ExceptionClassifier() {
    }

    /**
     * Determines whether the given throwable represents a retryable transient database error.
     *
     * @param throwable Exception to evaluate
     * @return true if error is safe to retry from a transient fault perspective
     */
    public static boolean isRetryable(Throwable throwable) {
        if (throwable == null) {
            return false;
        }

        // Direct Spring transient exceptions
        if (throwable instanceof CannotAcquireLockException ||
                throwable instanceof PessimisticLockingFailureException ||
                throwable instanceof QueryTimeoutException ||
                throwable instanceof TransientDataAccessException) {
            return true;
        }

        // Inspect causes for SQLException
        Throwable cause = throwable;
        while (cause != null) {
            if (cause instanceof SQLException sqlEx) {
                String sqlState = sqlEx.getSQLState();
                if (sqlState != null && RETRYABLE_SQL_STATES.contains(sqlState)) {
                    return true;
                }
                // MySQL deadlock error code: 1213, lock wait timeout: 1205
                int errorCode = sqlEx.getErrorCode();
                if (errorCode == 1213 || errorCode == 1205) {
                    return true;
                }
            }
            cause = cause.getCause();
        }

        return false;
    }

    /**
     * Translates an arbitrary database exception into the appropriate PlatformDataAccessException subclass.
     */
    public static PlatformDataAccessException translate(String operation, String sql, Throwable throwable) {
        if (throwable instanceof PlatformDataAccessException pdae) {
            return pdae;
        }

        String message = throwable.getMessage() != null ? throwable.getMessage() : throwable.getClass().getSimpleName();

        if (throwable instanceof DuplicateKeyException) {
            return new DataAccessConstraintException(operation, sql, "Duplicate key violation: " + message, throwable);
        }
        if (throwable instanceof DataIntegrityViolationException) {
            return new DataAccessConstraintException(operation, sql, "Data integrity constraint violation: " + message, throwable);
        }
        if (throwable instanceof QueryTimeoutException) {
            return new DataAccessTimeoutException(operation, sql, "Query execution timed out: " + message, throwable);
        }
        if (throwable instanceof DataAccessResourceFailureException) {
            return new DataAccessConnectionException(operation, sql, "Database connection failure: " + message, throwable);
        }
        if (throwable instanceof IncorrectResultSizeDataAccessException) {
            return new DataAccessQueryException(operation, sql, "Incorrect result size: " + message, throwable);
        }

        // Inspect nested SQLException
        Throwable cause = throwable;
        while (cause != null) {
            if (cause instanceof SQLException sqlEx) {
                String sqlState = sqlEx.getSQLState();
                if (sqlState != null) {
                    if (sqlState.startsWith("23")) {
                        return new DataAccessConstraintException(operation, sql, "Constraint violation (SQLState " + sqlState + "): " + message, throwable);
                    }
                    if (sqlState.startsWith("08")) {
                        return new DataAccessConnectionException(operation, sql, "Connection failure (SQLState " + sqlState + "): " + message, throwable);
                    }
                    if (sqlState.equals("55P03") || sqlState.equals("40001") || sqlState.equals("40P01")) {
                        return new DataAccessConnectionException(operation, sql, "Transient lock/serialization failure (SQLState " + sqlState + "): " + message, throwable);
                    }
                }
            }
            cause = cause.getCause();
        }

        return new DataAccessQueryException(operation, sql, "Execution failed: " + message, throwable);
    }
}
