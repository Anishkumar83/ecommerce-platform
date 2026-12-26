package com.ecommerce.platform.workflow;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Smoke test proving the Testcontainers + Flyway integration-test infrastructure works:
 * a real PostgreSQL container starts, Spring wires a DataSource against it, Flyway runs
 * the service's Postgres-specific migrations against it, and basic queries succeed.
 */
@SpringBootTest
class FlywayMigrationSmokeTest extends AbstractIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void selectOneSucceedsAgainstContainerizedPostgres() {
        Integer result = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
        assertEquals(1, result);
    }

    @Test
    void flywayMigrationsCreateWorkflowSchemaTables() {
        Integer tableCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'workflow' AND table_name = 'workflow_definition'",
                Integer.class);
        assertEquals(1, tableCount);
    }
}
