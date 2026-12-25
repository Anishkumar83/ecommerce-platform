package com.ecommerce.platform.data.dialect;

import com.ecommerce.platform.data.exception.DataAccessDialectException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class DialectTest {

    @Test
    @DisplayName("PostgresDialect generates correct pagination, count query, and quoting")
    void testPostgresDialect() {
        DatabaseDialect dialect = new PostgresDialect();
        assertEquals("PostgreSQL", dialect.getDatabaseProductName());
        assertEquals("SELECT * FROM items LIMIT 10 OFFSET 20", dialect.paginate("SELECT * FROM items", 20, 10));
        assertEquals("SELECT COUNT(*) FROM (SELECT * FROM items) AS count_query_wrapper", dialect.countQuery("SELECT * FROM items"));
        assertEquals("\"order_id\"", dialect.quoteIdentifier("order_id"));
        assertTrue(dialect.supportsGeneratedKeys());
    }

    @Test
    @DisplayName("MySqlDialect generates correct pagination, count query, and backticks quoting")
    void testMySqlDialect() {
        DatabaseDialect dialect = new MySqlDialect();
        assertEquals("MySQL", dialect.getDatabaseProductName());
        assertEquals("SELECT * FROM items LIMIT 20, 10", dialect.paginate("SELECT * FROM items", 20, 10));
        assertEquals("SELECT COUNT(*) FROM (SELECT * FROM items) AS count_query_wrapper", dialect.countQuery("SELECT * FROM items"));
        assertEquals("`order_id`", dialect.quoteIdentifier("order_id"));
    }

    @Test
    @DisplayName("OracleDialect generates OFFSET/FETCH pagination and standard count query")
    void testOracleDialect() {
        DatabaseDialect dialect = new OracleDialect();
        assertEquals("Oracle", dialect.getDatabaseProductName());
        assertEquals("SELECT * FROM items OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY", dialect.paginate("SELECT * FROM items", 20, 10));
        assertEquals("SELECT COUNT(*) FROM (SELECT * FROM items)", dialect.countQuery("SELECT * FROM items"));
        assertEquals("\"order_id\"", dialect.quoteIdentifier("order_id"));
    }

    @Test
    @DisplayName("DialectResolver resolves known products and throws on unsupported")
    void testDialectResolver() {
        DialectResolver resolver = new DialectResolver();
        assertInstanceOf(PostgresDialect.class, resolver.resolveByName("PostgreSQL"));
        assertInstanceOf(PostgresDialect.class, resolver.resolveByName("H2"));
        assertInstanceOf(MySqlDialect.class, resolver.resolveByName("MySQL"));
        assertInstanceOf(MySqlDialect.class, resolver.resolveByName("MariaDB"));
        assertInstanceOf(OracleDialect.class, resolver.resolveByName("Oracle"));

        assertThrows(DataAccessDialectException.class, () -> resolver.resolveByName("UnknownDB"));
    }

    @Test
    @DisplayName("DialectResolver supports custom dialect registration")
    void testCustomDialectRegistration() {
        DialectResolver resolver = new DialectResolver();
        DatabaseDialect custom = new DatabaseDialect() {
            @Override
            public String getDatabaseProductName() { return "CustomDB"; }
            @Override
            public String paginate(String baseSql, long offset, int limit) { return baseSql + " TOP " + limit; }
            @Override
            public String countQuery(String baseSql) { return "COUNT " + baseSql; }
            @Override
            public String quoteIdentifier(String identifier) { return "[" + identifier + "]"; }
            @Override
            public boolean supportsGeneratedKeys() { return false; }
        };

        resolver.registerDialect("customdb", custom);
        DatabaseDialect resolved = resolver.resolveByName("customdb");
        assertEquals("CustomDB", resolved.getDatabaseProductName());
        assertEquals("[id]", resolved.quoteIdentifier("id"));
    }
}
