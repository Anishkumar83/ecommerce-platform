package com.ecommerce.platform.data.filter;

/**
 * Supported comparison operators for the platform filter engine.
 */
public enum FilterOperator {
    EQ("="),
    NE("<>"),
    GT(">"),
    GTE(">="),
    LT("<"),
    LTE("<="),
    LIKE("LIKE"),
    /** Case-insensitive LIKE, compiled portably as LOWER(column) LIKE LOWER(:param). */
    LIKE_IGNORE_CASE("LIKE"),
    IN("IN"),
    NOT_IN("NOT IN"),
    IS_NULL("IS NULL"),
    IS_NOT_NULL("IS NOT NULL"),
    BETWEEN("BETWEEN");

    private final String sqlToken;

    FilterOperator(String sqlToken) {
        this.sqlToken = sqlToken;
    }

    public String getSqlToken() {
        return sqlToken;
    }
}
