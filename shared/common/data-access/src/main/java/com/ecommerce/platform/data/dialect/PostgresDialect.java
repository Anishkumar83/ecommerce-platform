package com.ecommerce.platform.data.dialect;

import java.util.Objects;

/**
 * PostgreSQL dialect implementation.
 */
public class PostgresDialect implements DatabaseDialect {

    @Override
    public String getDatabaseProductName() {
        return "PostgreSQL";
    }

    @Override
    public String paginate(String baseSql, long offset, int limit) {
        Objects.requireNonNull(baseSql, "baseSql must not be null");
        return baseSql.stripTrailing() + " LIMIT " + limit + " OFFSET " + offset;
    }

    @Override
    public String countQuery(String baseSql) {
        Objects.requireNonNull(baseSql, "baseSql must not be null");
        return "SELECT COUNT(*) FROM (" + baseSql.stripTrailing() + ") AS count_query_wrapper";
    }

    @Override
    public String quoteIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return identifier;
        }
        return "\"" + identifier.replace("\"", "\"\"") + "\"";
    }

    @Override
    public boolean supportsGeneratedKeys() {
        return true;
    }
}
