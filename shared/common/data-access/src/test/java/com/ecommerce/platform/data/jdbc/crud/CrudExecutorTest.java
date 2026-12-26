package com.ecommerce.platform.data.jdbc.crud;

import com.ecommerce.platform.data.dialect.PostgresDialect;
import com.ecommerce.platform.data.exception.DataAccessOptimisticLockException;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutorImpl;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutorImpl;
import com.ecommerce.platform.data.observability.DataAccessListener;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;

import javax.sql.DataSource;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class CrudExecutorTest {

    record TestEntity(Long id, String name, Long version) {}

    private JdbcTemplate jdbcTemplate;
    private CrudExecutor<TestEntity, Long> crudExecutor;
    private TableMetadata<TestEntity, Long> metadata;

    @BeforeEach
    void setup() {
        DataSource dataSource = new EmbeddedDatabaseBuilder()
                .setType(EmbeddedDatabaseType.H2)
                .generateUniqueName(true)
                .build();
        this.jdbcTemplate = new JdbcTemplate(dataSource);
        DataAccessListener listener = new DataAccessListener() {};
        JdbcQueryExecutor queryExecutor = new JdbcQueryExecutorImpl(jdbcTemplate, listener);
        JdbcUpdateExecutor updateExecutor = new JdbcUpdateExecutorImpl(jdbcTemplate, listener);
        this.crudExecutor = new CrudExecutorImpl<>(queryExecutor, updateExecutor, new PostgresDialect());

        jdbcTemplate.execute("CREATE TABLE sample_entities (id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100), version BIGINT)");

        this.metadata = TableMetadata.<TestEntity, Long>builder()
                .tableName("sample_entities")
                .idColumnName("id")
                .idGenerated(true)
                .versionColumnName("version")
                .idExtractor(TestEntity::id)
                .versionExtractor(TestEntity::version)
                .columnExtractor(e -> Map.of("name", e.name(), "version", e.version() != null ? e.version() : 1L))
                .rowMapper((rs, n) -> new TestEntity(rs.getLong("id"), rs.getString("name"), rs.getLong("version")))
                .build();
    }

    @Test
    @DisplayName("Creates entity and retrieves generated ID")
    void testCreateGeneratedId() {
        TestEntity entity = new TestEntity(null, "Test Item", 1L);
        Long id = crudExecutor.create(entity, metadata);

        assertNotNull(id);
        assertTrue(id > 0);

        Optional<TestEntity> found = crudExecutor.findById(id, metadata);
        assertTrue(found.isPresent());
        assertEquals("Test Item", found.get().name());
        assertEquals(1L, found.get().version());
    }

    @Test
    @DisplayName("FindById returns empty optional for non-existent record")
    void testFindByIdMissing() {
        Optional<TestEntity> found = crudExecutor.findById(9999L, metadata);
        assertTrue(found.isEmpty());
    }

    @Test
    @DisplayName("Updates entity with optimistic locking and verifies version increment")
    void testOptimisticLockingSuccess() {
        Long id = crudExecutor.create(new TestEntity(null, "Initial Name", 1L), metadata);

        TestEntity loaded = crudExecutor.findById(id, metadata).orElseThrow();
        assertEquals(1L, loaded.version());

        TestEntity updated = new TestEntity(id, "Updated Name", loaded.version());
        int affected = crudExecutor.update(updated, metadata, true);
        assertEquals(1, affected);

        TestEntity reloaded = crudExecutor.findById(id, metadata).orElseThrow();
        assertEquals("Updated Name", reloaded.name());
        assertEquals(2L, reloaded.version()); // incremented to 2
    }

    @Test
    @DisplayName("Optimistic lock failure throws DataAccessConstraintException on version mismatch")
    void testOptimisticLockFailure() {
        Long id = crudExecutor.create(new TestEntity(null, "Item", 1L), metadata);

        // Outdated entity with old version 0
        TestEntity staleEntity = new TestEntity(id, "Stale Update", 0L);

        assertThrows(DataAccessOptimisticLockException.class, () ->
                crudExecutor.update(staleEntity, metadata, true));
    }

    @Test
    @DisplayName("Deletes entity by ID")
    void testDeleteById() {
        Long id = crudExecutor.create(new TestEntity(null, "To Delete", 1L), metadata);
        assertTrue(crudExecutor.findById(id, metadata).isPresent());

        int deleted = crudExecutor.deleteById(id, metadata);
        assertEquals(1, deleted);
        assertTrue(crudExecutor.findById(id, metadata).isEmpty());
    }
}
