package com.ecommerce.platform.data.autoconfigure;

import com.ecommerce.platform.data.cache.CacheCoordinator;
import com.ecommerce.platform.data.cache.CachePolicy;
import com.ecommerce.platform.data.cache.CacheProvider;
import com.ecommerce.platform.data.cache.LocalCacheProvider;
import com.ecommerce.platform.data.dialect.DatabaseDialect;
import com.ecommerce.platform.data.dialect.DialectResolver;
import com.ecommerce.platform.data.dialect.PostgresDialect;
import com.ecommerce.platform.data.filter.FilterEngine;
import com.ecommerce.platform.data.jdbc.batch.JdbcBatchExecutor;
import com.ecommerce.platform.data.jdbc.batch.JdbcBatchExecutorImpl;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutorImpl;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutorImpl;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutorImpl;
import com.ecommerce.platform.data.observability.CompositeDataAccessListener;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.observability.LoggingDataAccessListener;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.pagination.PaginationExecutorImpl;
import com.ecommerce.platform.data.resolver.BatchOperationHandler;
import com.ecommerce.platform.data.resolver.JdbcOperationHandler;
import com.ecommerce.platform.data.resolver.JdbcOperationResolver;
import com.ecommerce.platform.data.resolver.QueryOperationHandler;
import com.ecommerce.platform.data.resolver.UpdateOperationHandler;
import com.ecommerce.platform.data.retry.BackoffStrategy;
import com.ecommerce.platform.data.retry.RetryExecutor;
import com.ecommerce.platform.data.retry.RetryPolicy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.util.ArrayList;
import java.util.List;

/**
 * Spring Boot auto-configuration for the data-access capability library.
 * Automatically configures executors, resolvers, dialects, retry, caching,
 * pagination, and filter capabilities when a JdbcTemplate bean is available.
 *
 * All beans are registered conditionally with {@code @ConditionalOnMissingBean}
 * allowing consuming applications to override default implementations.
 */
@Slf4j
@AutoConfiguration(afterName = {
        "org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration",
        "org.springframework.boot.jdbc.autoconfigure.JdbcTemplateAutoConfiguration",
        "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration",
        "org.springframework.boot.autoconfigure.jdbc.JdbcTemplateAutoConfiguration"
})
@ConditionalOnClass(JdbcTemplate.class)
@EnableConfigurationProperties(DataAccessProperties.class)
public class DataAccessAutoConfiguration {

    public DataAccessAutoConfiguration() {
        log.info("DataAccessAutoConfiguration initialized");
    }

    @Bean
    @ConditionalOnMissingBean
    public DataAccessListener dataAccessListener(
            DataAccessProperties properties,
            ObjectProvider<List<DataAccessListener>> customListeners) {
        List<DataAccessListener> listeners = new ArrayList<>();

        if (properties.getLogging().isEnabled()) {
            listeners.add(new LoggingDataAccessListener(properties.getLogging().isLogSql()));
        }

        List<DataAccessListener> provided = customListeners.getIfAvailable();
        if (provided != null) {
            listeners.addAll(provided);
        }

        return new CompositeDataAccessListener(listeners);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcTemplate.class)
    public JdbcQueryExecutor jdbcQueryExecutor(JdbcTemplate jdbcTemplate, DataAccessListener listener) {
        return new JdbcQueryExecutorImpl(jdbcTemplate, listener);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcTemplate.class)
    public JdbcUpdateExecutor jdbcUpdateExecutor(JdbcTemplate jdbcTemplate, DataAccessListener listener) {
        return new JdbcUpdateExecutorImpl(jdbcTemplate, listener);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcTemplate.class)
    public JdbcBatchExecutor jdbcBatchExecutor(JdbcTemplate jdbcTemplate, DataAccessListener listener) {
        return new JdbcBatchExecutorImpl(jdbcTemplate, listener);
    }

    @Bean
    @ConditionalOnMissingBean
    public DialectResolver dialectResolver() {
        return new DialectResolver();
    }

    @Bean
    @ConditionalOnMissingBean
    public DatabaseDialect databaseDialect(
            DataAccessProperties properties,
            DialectResolver resolver,
            ObjectProvider<DataSource> dataSourceProvider) {
        String dbType = properties.getDialect().getDatabaseType();
        if (dbType != null && !dbType.isBlank()) {
            return resolver.resolveByName(dbType);
        }

        DataSource ds = dataSourceProvider.getIfAvailable();
        if (ds != null) {
            try {
                return resolver.resolve(ds);
            } catch (Exception ignored) {
                // Fallback to PostgreSQL
            }
        }

        return new PostgresDialect();
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcQueryExecutor.class)
    public QueryOperationHandler queryOperationHandler(JdbcQueryExecutor queryExecutor) {
        return new QueryOperationHandler(queryExecutor);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcUpdateExecutor.class)
    public UpdateOperationHandler updateOperationHandler(JdbcUpdateExecutor updateExecutor) {
        return new UpdateOperationHandler(updateExecutor);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcBatchExecutor.class)
    public BatchOperationHandler batchOperationHandler(JdbcBatchExecutor batchExecutor) {
        return new BatchOperationHandler(batchExecutor);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcOperationHandler.class)
    public JdbcOperationResolver jdbcOperationResolver(List<JdbcOperationHandler<?, ?>> handlers) {
        return new JdbcOperationResolver(handlers);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean(JdbcQueryExecutor.class)
    public PaginationExecutor paginationExecutor(
            JdbcQueryExecutor queryExecutor,
            DatabaseDialect dialect,
            DataAccessProperties properties) {
        return new PaginationExecutorImpl(queryExecutor, dialect, properties.getPagination().getMaxPageSize());
    }

    @Bean
    @ConditionalOnMissingBean
    public FilterEngine filterEngine() {
        return new FilterEngine();
    }

    @Bean
    @ConditionalOnMissingBean
    public RetryPolicy retryPolicy(DataAccessProperties properties) {
        DataAccessProperties.Retry r = properties.getRetry();
        BackoffStrategy strategy = "fixed".equalsIgnoreCase(r.getBackoffType()) ?
                BackoffStrategy.fixed(r.getInitialDelay()) :
                BackoffStrategy.exponential(r.getInitialDelay(), r.getMultiplier(), r.getMaxDelay());

        return RetryPolicy.builder()
                .enabled(r.isEnabled())
                .maxAttempts(r.getMaxAttempts())
                .backoffStrategy(strategy)
                .build();
    }

    @Bean
    @ConditionalOnMissingBean
    public RetryExecutor retryExecutor(RetryPolicy policy, DataAccessListener listener) {
        return new RetryExecutor(policy, listener);
    }

    @Bean
    @ConditionalOnMissingBean
    public CacheProvider cacheProvider(DataAccessProperties properties) {
        return new LocalCacheProvider(properties.getCache().getMaxSize());
    }

    @Bean
    @ConditionalOnMissingBean
    public CachePolicy cachePolicy(DataAccessProperties properties) {
        DataAccessProperties.Cache c = properties.getCache();
        return CachePolicy.builder()
                .enabled(c.isEnabled())
                .defaultTtl(c.getDefaultTtl())
                .failMode(c.getFailMode())
                .build();
    }

    @Bean
    @ConditionalOnMissingBean
    public CacheCoordinator cacheCoordinator(CacheProvider provider, CachePolicy policy) {
        return new CacheCoordinator(provider, policy);
    }

    @Bean
    @ConditionalOnMissingBean
    @ConditionalOnBean({JdbcQueryExecutor.class, JdbcUpdateExecutor.class})
    public <T, ID> CrudExecutor<T, ID> crudExecutor(
            JdbcQueryExecutor queryExecutor,
            JdbcUpdateExecutor updateExecutor,
            DatabaseDialect dialect) {
        return new CrudExecutorImpl<>(queryExecutor, updateExecutor, dialect);
    }
}
