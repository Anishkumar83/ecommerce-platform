package com.ecommerce.platform.party;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Base class for Postgres-backed integration tests.
 *
 * <p>Starts a real PostgreSQL container via Testcontainers so that Flyway migrations
 * relying on Postgres-specific SQL (JSONB columns, GIN indexes, partial indexes, TIMESTAMPTZ)
 * can run against a real database engine instead of H2.
 *
 * <p>Concrete subclasses must be annotated with {@code @SpringBootTest} (or another
 * Spring-context-bootstrapping annotation) for {@link DynamicPropertySource} to take effect --
 * it only works inside a live Spring test context.
 */
public abstract class AbstractIntegrationTest {

    // One container for the whole test JVM: Spring caches contexts across test classes, so a
    // per-class container would leave cached contexts pointing at a stopped database.
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine")
            .withDatabaseName("ecommerce_test");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void registerProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl() + "&currentSchema=party_mgmt");
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.flyway.schemas", () -> "party_mgmt");
        registry.add("spring.flyway.default-schema", () -> "party_mgmt");
    }
}
