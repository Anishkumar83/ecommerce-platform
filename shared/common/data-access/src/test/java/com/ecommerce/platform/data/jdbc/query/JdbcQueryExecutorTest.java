package com.ecommerce.platform.data.jdbc.query;

import com.ecommerce.platform.data.api.ExpectedRows;
import com.ecommerce.platform.data.api.QueryRequest;
import com.ecommerce.platform.data.exception.DataAccessQueryException;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.observability.ExecutionContext;
import com.ecommerce.platform.data.observability.ExecutionResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;

import javax.sql.DataSource;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class JdbcQueryExecutorTest {

    private JdbcTemplate jdbcTemplate;
    private TestListener listener;
    private JdbcQueryExecutor queryExecutor;

    static class TestListener implements DataAccessListener {
        final List<String> beforeEvents = new ArrayList<>();
        final List<String> afterEvents = new ArrayList<>();
        final List<String> errorEvents = new ArrayList<>();

        @Override
        public void beforeExecute(ExecutionContext context) {
            beforeEvents.add(context.getOperation());
        }

        @Override
        public void afterExecute(ExecutionContext context, ExecutionResult result) {
            afterEvents.add(context.getOperation() + ":rows=" + result.resultSize());
        }

        @Override
        public void onError(ExecutionContext context, Throwable throwable) {
            errorEvents.add(context.getOperation() + ":error=" + throwable.getClass().getSimpleName());
        }
    }

    @BeforeEach
    void setup() {
        DataSource dataSource = new EmbeddedDatabaseBuilder()
                .setType(EmbeddedDatabaseType.H2)
                .generateUniqueName(true)
                .build();
        this.jdbcTemplate = new JdbcTemplate(dataSource);
        this.listener = new TestListener();
        this.queryExecutor = new JdbcQueryExecutorImpl(jdbcTemplate, listener);

        jdbcTemplate.execute("CREATE TABLE users (id BIGINT PRIMARY KEY, name VARCHAR(100), email VARCHAR(100))");
        jdbcTemplate.execute("INSERT INTO users VALUES (1, 'Alice', 'alice@example.com')");
        jdbcTemplate.execute("INSERT INTO users VALUES (2, 'Bob', 'bob@example.com')");
    }

    @Test
    @DisplayName("Query multiple rows with positional parameters")
    void testQueryPositional() {
        List<String> names = queryExecutor.queryForList(
                "SELECT name FROM users WHERE id > ? ORDER BY id",
                (rs, rowNum) -> rs.getString("name"),
                0L
        );

        assertEquals(List.of("Alice", "Bob"), names);
        assertEquals(1, listener.beforeEvents.size());
        assertEquals("QUERY:rows=2", listener.afterEvents.get(0));
    }

    @Test
    @DisplayName("Query with named parameters")
    void testQueryNamed() {
        Optional<String> name = queryExecutor.queryForOptional(
                "SELECT name FROM users WHERE id = :id",
                Map.of("id", 1L),
                (rs, rowNum) -> rs.getString("name")
        );

        assertTrue(name.isPresent());
        assertEquals("Alice", name.get());
    }

    @Test
    @DisplayName("queryForObject throws if zero rows returned and EXACTLY_ONE required")
    void testQueryExpectedRowsExactlyOneZero() {
        QueryRequest<String> req = QueryRequest.<String>builder()
                .sql("SELECT name FROM users WHERE id = :id")
                .param("id", 999L)
                .rowMapper((rs, rowNum) -> rs.getString("name"))
                .expectedRows(ExpectedRows.EXACTLY_ONE)
                .build();

        DataAccessQueryException ex = assertThrows(DataAccessQueryException.class, () -> queryExecutor.query(req));
        assertTrue(ex.getMessage().contains("zero rows"));
        assertEquals(1, listener.errorEvents.size());
    }

    @Test
    @DisplayName("queryForObject throws if multiple rows returned when EXACTLY_ONE required")
    void testQueryExpectedRowsExactlyOneMultiple() {
        QueryRequest<String> req = QueryRequest.<String>builder()
                .sql("SELECT name FROM users WHERE id > :id")
                .param("id", 0L)
                .rowMapper((rs, rowNum) -> rs.getString("name"))
                .expectedRows(ExpectedRows.EXACTLY_ONE)
                .build();

        DataAccessQueryException ex = assertThrows(DataAccessQueryException.class, () -> queryExecutor.query(req));
        assertTrue(ex.getMessage().contains("2 rows"));
    }

    @Test
    @DisplayName("queryForList as map returns column map correctly")
    void testQueryMap() {
        List<Map<String, Object>> rows = queryExecutor.queryForList("SELECT id, name FROM users WHERE id = ?", 1L);
        assertEquals(1, rows.size());
        assertEquals("Alice", rows.get(0).get("NAME"));
    }
}
