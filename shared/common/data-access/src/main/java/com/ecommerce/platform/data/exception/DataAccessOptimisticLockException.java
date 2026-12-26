package com.ecommerce.platform.data.exception;

/**
 * Raised when a version-checked update matches no row, so callers can tell a concurrent
 * modification apart from a genuine constraint violation such as a duplicate key.
 */
public class DataAccessOptimisticLockException extends DataAccessConstraintException {
    public DataAccessOptimisticLockException(String operation, String sql, String message) {
        super(operation, sql, message, null);
    }
}
