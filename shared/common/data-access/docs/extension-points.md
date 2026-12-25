# Extension Points & Customization Guide

The `data-access` library follows the Open-Closed Principle (OCP). Consuming services can extend, customize, or override library behaviors without modifying library source code.

---

## 1. Custom Operation Handlers (`JdbcOperationHandler`)

When a service needs to execute operations beyond standard queries, updates, and batches (e.g. PostgreSQL vector similarity search, stored procedure execution, or bulk COPY):

1. Implement `JdbcOperationHandler<REQ, RES>`:
```java
@Component
public class StoredProcedureOperationHandler implements JdbcOperationHandler<ProcedureRequest, ProcedureResult> {

    private final JdbcTemplate jdbcTemplate;

    public StoredProcedureOperationHandler(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public boolean supports(OperationType operationType) {
        return operationType == OperationType.PROCEDURE;
    }

    @Override
    public ProcedureResult handle(ProcedureRequest request, ExecutionOptions options) {
        // Custom stored procedure call logic
        return new ProcedureResult(...);
    }
}
```
2. The handler is automatically detected by Spring Boot and registered with `JdbcOperationResolver`. Consuming code dispatches to it:
```java
ProcedureResult result = resolver.dispatch(OperationType.PROCEDURE, procRequest, options);
```

---

## 2. Custom Database Dialects

If an e-commerce service introduces a new database engine (e.g. CockroachDB, TiDB, ClickHouse, SQLite):

1. Implement `DatabaseDialect`:
```java
public class ClickHouseDialect implements DatabaseDialect {
    @Override
    public String getDatabaseProductName() { return "ClickHouse"; }

    @Override
    public String paginate(String sql, int offset, int limit) {
        return sql + " LIMIT " + limit + " OFFSET " + offset;
    }

    @Override
    public String count(String baseSql) {
        return "SELECT count() FROM (" + baseSql + ") AS _cnt";
    }

    @Override
    public String quoteIdentifier(String identifier) {
        return "`" + identifier + "`";
    }
}
```
2. Register the dialect bean in Spring configuration:
```java
@Configuration
public class ClickHouseConfig {
    @Bean
    public DatabaseDialect databaseDialect() {
        return new ClickHouseDialect();
    }
}
```
Because `DataAccessAutoConfiguration` marks `databaseDialect()` with `@ConditionalOnMissingBean`, your custom dialect seamlessly supersedes the default.

---

## 3. Custom Observability Listeners

To emit metrics to Prometheus, Micrometer, or OpenTelemetry:

```java
@Component
public class MicrometerDataAccessListener implements DataAccessListener {

    private final MeterRegistry meterRegistry;

    public MicrometerDataAccessListener(MeterRegistry meterRegistry) {
        this.meterRegistry = meterRegistry;
    }

    @Override
    public void onExecutionSuccess(ExecutionContext context, ExecutionResult result) {
        Timer.builder("db.execution.time")
                .tag("operation", context.getOperationName())
                .register(meterRegistry)
                .record(context.getElapsedDuration());
    }

    @Override
    public void onExecutionFailure(ExecutionContext context, Exception exception) {
        Counter.builder("db.execution.errors")
                .tag("operation", context.getOperationName())
                .tag("error", exception.getClass().getSimpleName())
                .register(meterRegistry)
                .increment();
    }
}
```
Spring Boot automatically collects all `DataAccessListener` beans and aggregates them into `CompositeDataAccessListener`.

---

## 4. Custom Cache Provider (Redis / Hazelcast)

To replace the in-memory `LocalCacheProvider` with a distributed Redis cache:

```java
@Configuration
public class RedisCacheConfig {

    @Bean
    public CacheProvider cacheProvider(RedisTemplate<String, Object> redisTemplate) {
        return new RedisCacheProvider(redisTemplate);
    }
}
```
The `@ConditionalOnMissingBean` ensures that `LocalCacheProvider` backs off automatically.
