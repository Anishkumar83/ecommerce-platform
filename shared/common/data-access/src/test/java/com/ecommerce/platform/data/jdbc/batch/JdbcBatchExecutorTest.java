package com.ecommerce.platform.data.jdbc.batch;

import com.ecommerce.platform.data.api.BatchRequest;
import com.ecommerce.platform.data.api.BatchResult;
import com.ecommerce.platform.data.observability.DataAccessListener;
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

import static org.junit.jupiter.api.Assertions.*;

class JdbcBatchExecutorTest {

    private JdbcTemplate jdbcTemplate;
    private JdbcBatchExecutor batchExecutor;

    @BeforeEach
    void setup() {
        DataSource dataSource = new EmbeddedDatabaseBuilder()
                .setType(EmbeddedDatabaseType.H2)
                .generateUniqueName(true)
                .build();
        this.jdbcTemplate = new JdbcTemplate(dataSource);
        this.batchExecutor = new JdbcBatchExecutorImpl(jdbcTemplate, new DataAccessListener() {});

        jdbcTemplate.execute("CREATE TABLE audit_logs (id BIGINT AUTO_INCREMENT PRIMARY KEY, action VARCHAR(100), user_id VARCHAR(50))");
    }

    @Test
    @DisplayName("Batch insert with positional parameters and chunking")
    void testPositionalBatchWithChunking() {
        List<Object[]> batch = new ArrayList<>();
        for (int i = 0; i < 25; i++) {
            batch.add(new Object[]{"ACTION_" + i, "USER_" + i});
        }

        BatchRequest request = BatchRequest.builder()
                .sql("INSERT INTO audit_logs(action, user_id) VALUES (?, ?)")
                .positionalParameterSets(batch)
                .batchSize(10) // Chunk into 10, 10, 5
                .build();

        BatchResult result = batchExecutor.executeBatch(request);
        assertEquals(25, result.getTotalAffectedRows());
        assertEquals(25, result.getBatchAffectedRows().length);

        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM audit_logs", Integer.class);
        assertEquals(25, count);
    }

    @Test
    @DisplayName("Batch insert with named parameters")
    void testNamedBatch() {
        List<Map<String, Object>> batch = List.of(
                Map.of("act", "LOGIN", "uid", "U1"),
                Map.of("act", "LOGOUT", "uid", "U1")
        );

        int[] affected = batchExecutor.batchUpdateNamed(
                "INSERT INTO audit_logs(action, user_id) VALUES (:act, :uid)",
                batch
        );

        assertEquals(2, affected.length);
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM audit_logs", Integer.class);
        assertEquals(2, count);
    }
}
