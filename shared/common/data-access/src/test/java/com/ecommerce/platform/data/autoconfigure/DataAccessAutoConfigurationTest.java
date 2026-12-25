package com.ecommerce.platform.data.autoconfigure;

import com.ecommerce.platform.data.cache.CacheCoordinator;
import com.ecommerce.platform.data.dialect.DatabaseDialect;
import com.ecommerce.platform.data.dialect.MySqlDialect;
import com.ecommerce.platform.data.filter.FilterEngine;
import com.ecommerce.platform.data.jdbc.batch.JdbcBatchExecutor;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.resolver.JdbcOperationResolver;
import com.ecommerce.platform.data.retry.RetryExecutor;
import com.ecommerce.platform.data.retry.RetryPolicy;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;

import javax.sql.DataSource;

import static org.assertj.core.api.Assertions.assertThat;

class DataAccessAutoConfigurationTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(DataAccessAutoConfiguration.class));

    @Configuration
    static class JdbcConfiguration {
        @Bean
        public DataSource dataSource() {
            return new EmbeddedDatabaseBuilder()
                    .setType(EmbeddedDatabaseType.H2)
                    .generateUniqueName(true)
                    .build();
        }

        @Bean
        public JdbcTemplate jdbcTemplate(DataSource dataSource) {
            return new JdbcTemplate(dataSource);
        }
    }

    @Configuration
    static class CustomDialectOverrideConfig {
        @Bean
        public DatabaseDialect databaseDialect() {
            return new MySqlDialect();
        }
    }

    @Test
    @DisplayName("Auto-configuration back off when JdbcTemplate is not present")
    void testBacksOffWithoutJdbcTemplate() {
        contextRunner.run(context -> {
            assertThat(context).doesNotHaveBean(JdbcQueryExecutor.class);
            assertThat(context).doesNotHaveBean(JdbcUpdateExecutor.class);
            assertThat(context).doesNotHaveBean(JdbcOperationResolver.class);
        });
    }

    @Test
    @DisplayName("Auto-configures all core and optional beans when JdbcTemplate is present")
    void testAutoConfiguresAllBeans() {
        contextRunner.withUserConfiguration(JdbcConfiguration.class).run(context -> {
            assertThat(context).hasSingleBean(JdbcQueryExecutor.class);
            assertThat(context).hasSingleBean(JdbcUpdateExecutor.class);
            assertThat(context).hasSingleBean(JdbcBatchExecutor.class);
            assertThat(context).hasSingleBean(JdbcOperationResolver.class);
            assertThat(context).hasSingleBean(PaginationExecutor.class);
            assertThat(context).hasSingleBean(FilterEngine.class);
            assertThat(context).hasSingleBean(RetryPolicy.class);
            assertThat(context).hasSingleBean(RetryExecutor.class);
            assertThat(context).hasSingleBean(CacheCoordinator.class);
            assertThat(context).hasSingleBean(CrudExecutor.class);
            assertThat(context).hasSingleBean(DatabaseDialect.class);
        });
    }

    @Test
    @DisplayName("Consuming service can override default beans (ConditionalOnMissingBean)")
    void testServiceBeanOverride() {
        contextRunner.withUserConfiguration(JdbcConfiguration.class, CustomDialectOverrideConfig.class).run(context -> {
            assertThat(context).hasSingleBean(DatabaseDialect.class);
            DatabaseDialect dialect = context.getBean(DatabaseDialect.class);
            assertThat(dialect).isInstanceOf(MySqlDialect.class);
        });
    }

    @Test
    @DisplayName("Binds configuration properties correctly")
    void testPropertyBinding() {
        contextRunner.withUserConfiguration(JdbcConfiguration.class)
                .withPropertyValues(
                        "data-access.retry.max-attempts=7",
                        "data-access.pagination.max-page-size=250",
                        "data-access.dialect.database-type=oracle"
                )
                .run(context -> {
                    RetryPolicy retryPolicy = context.getBean(RetryPolicy.class);
                    assertThat(retryPolicy.getMaxAttempts()).isEqualTo(7);

                    DataAccessProperties props = context.getBean(DataAccessProperties.class);
                    assertThat(props.getPagination().getMaxPageSize()).isEqualTo(250);
                    assertThat(props.getDialect().getDatabaseType()).isEqualTo("oracle");
                });
    }
}
