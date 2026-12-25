package com.ecommerce.platform.data.filter;

/**
 * Logical operators for combining filter criteria and nested groups.
 */
public enum LogicalOperator {
    ALL(" AND "),
    ANY(" OR ");

    private final String sqlToken;

    LogicalOperator(String sqlToken) {
        this.sqlToken = sqlToken;
    }

    public String getSqlToken() {
        return sqlToken;
    }
}
