package com.ecommerce.platform.party.config;

import lombok.extern.slf4j.Slf4j;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.output.MigrateResult;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

@Slf4j
@Configuration
public class FlywayConfig {

    @Value("${spring.flyway.schemas:party_mgmt}")
    private String schemas;

    @Value("${spring.flyway.default-schema:party_mgmt}")
    private String defaultSchema;

    @Value("${spring.flyway.locations:classpath:db/migration}")
    private String locations;

    @Value("${spring.flyway.baseline-on-migrate:true}")
    private boolean baselineOnMigrate;

    @Value("${spring.flyway.validate-on-migrate:true}")
    private boolean validateOnMigrate;

    @Bean(name = "flyway")
    public Flyway flyway(DataSource dataSource) {
        log.info("Executing Flyway database migrations for schema: {}", schemas);
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .schemas(schemas.split(","))
                .defaultSchema(defaultSchema)
                .locations(locations.split(","))
                .baselineOnMigrate(baselineOnMigrate)
                .validateOnMigrate(validateOnMigrate)
                .load();

        MigrateResult result = flyway.migrate();
        log.info("Flyway migration completed successfully. Executed {} migrations, target schema version: {}",
                result.migrationsExecuted, result.targetSchemaVersion);
        return flyway;
    }
}
