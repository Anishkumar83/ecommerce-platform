package com.ecommerce.platform.data.pagination;

import com.ecommerce.platform.data.dialect.PostgresDialect;
import com.ecommerce.platform.data.exception.DataAccessPaginationException;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutorImpl;
import com.ecommerce.platform.data.observability.DataAccessListener;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;

import javax.sql.DataSource;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PaginationExecutorTest {

    private PaginationExecutor paginationExecutor;

    @BeforeEach
    void setup() {
        DataSource dataSource = new EmbeddedDatabaseBuilder()
                .setType(EmbeddedDatabaseType.H2)
                .generateUniqueName(true)
                .build();
        JdbcTemplate jdbcTemplate = new JdbcTemplate(dataSource);
        JdbcQueryExecutor queryExecutor = new JdbcQueryExecutorImpl(jdbcTemplate, new DataAccessListener() {});
        this.paginationExecutor = new PaginationExecutorImpl(queryExecutor, new PostgresDialect(), 50);

        jdbcTemplate.execute("CREATE TABLE inventory (id INT PRIMARY KEY, name VARCHAR(50), qty INT)");
        for (int i = 1; i <= 25; i++) {
            jdbcTemplate.execute("INSERT INTO inventory VALUES (" + i + ", 'Item " + i + "', " + (i * 10) + ")");
        }
    }

    @Test
    @DisplayName("Paginates result set correctly with total count and slicing")
    void testPaginationSuccess() {
        PageRequest request = PageRequest.of(0, 10, SortOrder.asc("id"));
        PageResult<String> result = paginationExecutor.paginate(
                "SELECT name FROM inventory",
                request,
                (rs, n) -> rs.getString("name")
        );

        assertEquals(10, result.getContent().size());
        assertEquals("Item 1", result.getContent().get(0));
        assertEquals("Item 10", result.getContent().get(9));
        assertEquals(25L, result.getTotalElements());
        assertEquals(3, result.getTotalPages());
        assertTrue(result.hasNext());
        assertFalse(result.hasPrevious());
    }

    @Test
    @DisplayName("Paginates page 2 with named parameters")
    void testPaginationPage2NamedParams() {
        PageRequest request = PageRequest.of(2, 10, SortOrder.asc("id"));
        PageResult<String> result = paginationExecutor.paginate(
                "SELECT name FROM inventory WHERE qty >= :minQty",
                request,
                Map.of("minQty", 10),
                (rs, n) -> rs.getString("name")
        );

        assertEquals(5, result.getContent().size());
        assertEquals("Item 21", result.getContent().get(0));
        assertEquals(25L, result.getTotalElements());
        assertTrue(result.isLast());
        assertTrue(result.hasPrevious());
    }

    @Test
    @DisplayName("Rejects requested page size exceeding maximum configured limit")
    void testExcessivePageSizeRejected() {
        PageRequest request = PageRequest.of(0, 51); // Max is 50
        assertThrows(DataAccessPaginationException.class, () ->
                paginationExecutor.paginate("SELECT name FROM inventory", request, (rs, n) -> rs.getString("name")));
    }

    @Test
    @DisplayName("Rejects malicious sort property to prevent SQL injection")
    void testMaliciousSortPropertyRejected() {
        PageRequest request = PageRequest.of(0, 10, SortOrder.asc("id; DROP TABLE inventory; --"));
        assertThrows(DataAccessPaginationException.class, () ->
                paginationExecutor.paginate("SELECT name FROM inventory", request, (rs, n) -> rs.getString("name")));
    }

    @Test
    @DisplayName("Empty table returns empty PageResult without executing data query")
    void testEmptyTableReturnsEmptyPageResult() {
        PageRequest request = PageRequest.of(0, 10);
        PageResult<String> result = paginationExecutor.paginate(
                "SELECT name FROM inventory WHERE id > 1000",
                request,
                (rs, n) -> rs.getString("name")
        );

        assertEquals(0, result.getContent().size());
        assertEquals(0L, result.getTotalElements());
        assertEquals(0, result.getTotalPages());
    }
}
