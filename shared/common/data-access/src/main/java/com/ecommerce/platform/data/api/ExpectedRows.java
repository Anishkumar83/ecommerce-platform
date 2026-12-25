package com.ecommerce.platform.data.api;

/**
 * Declares the expected cardinality of a query result set.
 */
public enum ExpectedRows {
    /**
     * Expects exactly one row. Throws an exception if zero or more than one row is returned.
     */
    EXACTLY_ONE,

    /**
     * Expects zero or one row. Throws an exception if more than one row is returned.
     */
    AT_MOST_ONE,

    /**
     * Any number of rows is acceptable (including zero).
     */
    ANY
}
