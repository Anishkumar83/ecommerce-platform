package com.ecommerce.platform.data.dialect;

import java.util.Objects;

/**
 * Oracle 12c+ dialect implementation using standard ANSI SQL OFFSET/FETCH syntax.
 */
public class OracleDialect implements DatabaseDialect {

    @Override
    public String getDatabaseProductName() {
        return "Oracle";
    }

    @Override
    public String paginate(String baseSql, long offset, int limit) {
        Objects.requireNonNull(baseSql, "baseSql must not be null");
        return baseSql.stripTrailing() + " OFFSET " + offset + " ROWS FETCH NEXT " + limit + " ROWS ONLY";
    }

    @Override
    public String countQuery(String baseSql) {
        Objects.requireNonNull(baseSql, "baseSql must not be null");
        return "SELECT COUNT(*) FROM (" + baseSql.stripTrailing() + ")";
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
