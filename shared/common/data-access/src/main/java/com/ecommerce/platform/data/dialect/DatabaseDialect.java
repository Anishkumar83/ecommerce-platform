package com.ecommerce.platform.data.dialect;

/**
 * Abstraction for database-specific SQL generation, quoting, and pagination semantics.
 */
public interface DatabaseDialect {

    /**
     * Name of the database product handled by this dialect.
     */
    String getDatabaseProductName();

    /**
     * Builds a paginated SQL query from the given base SQL query.
     *
     * @param baseSql Base SELECT statement
     * @param offset  Row offset (0-indexed)
     * @param limit   Maximum rows to return
     * @return Dialect-specific paginated SQL statement
     */
    String paginate(String baseSql, long offset, int limit);

    /**
     * Generates a count query wrapping or transforming the base SQL statement.
     *
     * @param baseSql Base SELECT statement
     * @return Dialect-specific COUNT(*) statement
     */
    String countQuery(String baseSql);

    /**
     * Safely quotes an identifier (table name, column name).
     *
     * @param identifier Identifier to quote
     * @return Quoted identifier
     */
    String quoteIdentifier(String identifier);

    /**
     * Whether this database dialect supports JDBC generated keys.
     */
    boolean supportsGeneratedKeys();
}
