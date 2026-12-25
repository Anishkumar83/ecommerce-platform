package com.ecommerce.platform.data.exception;

/**
 * Thrown when an unsupported database vendor or dialect is requested.
 */
public class UnsupportedDialectException extends DataAccessDialectException {

    public UnsupportedDialectException(String databaseName) {
        super(databaseName);
    }
}
