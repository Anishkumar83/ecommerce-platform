# Troubleshooting & Diagnostic Guide

This guide provides fast diagnosis and resolution steps for common issues encountered when integrating or operating the `data-access` library.

---

## 1. `NoSuchBeanDefinitionException: No qualifying bean of type 'JdbcQueryExecutor'`

### Symptom
Application context startup fails with:
`UnsatisfiedDependencyException: ... No qualifying bean of type 'com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor' available`.

### Cause
The library's auto-configuration (`DataAccessAutoConfiguration`) requires a `JdbcTemplate` bean to be present in the application context before instantiating executors.

### Solution
Ensure the consuming service provides a `DataSource` and `JdbcTemplate`:
```java
@Configuration
public class DatabaseConfig {

    @Bean
    public DataSource dataSource() {
        // Configure HikariDataSource
    }

    @Bean
    public JdbcTemplate jdbcTemplate(DataSource dataSource) {
        return new JdbcTemplate(dataSource);
    }
}
```
If using Spring Boot's starters, ensure `spring-boot-starter-jdbc` is on the application's runtime classpath.

---

## 2. `DataAccessUnsafeWriteRetryException: Cannot retry write operation without explicit allowWriteRetry`

### Symptom
A database update fails immediately with `DataAccessUnsafeWriteRetryException` when a transient network glitch or deadlock occurs.

### Cause
By default, the library protects databases against non-idempotent write duplication. Retrying a write operation (e.g. stock deduction or order creation) without proof of idempotency can corrupt financial or inventory state.

### Solution
- If the write is **non-idempotent**: Do NOT enable retry. Let the exception propagate to the service boundary or saga orchestrator.
- If the write is **strictly idempotent** (e.g. an upsert or status transition with version check):
```java
ExecutionOptions options = ExecutionOptions.builder()
        .allowWriteRetry(true)
        .build();

retryExecutor.execute(() -> updateExecutor.update(request), options, "idempotent-upsert");
```

---

## 3. `DataAccessValidationException: Field is not whitelisted: [column_name]`

### Symptom
Dynamic search or filtering fails with `DataAccessValidationException: Field is not whitelisted`.

### Cause
The query requested filtering on a column that was not registered in the `FieldWhitelist`.

### Solution
Add the column name to the endpoint's whitelist:
```java
FieldWhitelist whitelist = FieldWhitelist.of("status", "created_at", "total_amount", "customer_id");
```
Ensure that internal or sensitive columns (e.g. `password_hash`, `ssn`) are never added to public whitelists.

---

## 4. `DataAccessRowCountMismatchException: Expected exactly 1 row, but found 0`

### Symptom
Calling `queryExecutor.queryForObject(request, mapper)` throws `DataAccessRowCountMismatchException`.

### Cause
The query was executed with `ExpectedRows.EXACTLY_ONE`, but the database matched zero rows.

### Solution
- If zero rows is a legitimate business possibility, use `queryForObject(...)` with `ExpectedRows.ZERO_OR_ONE` (which returns `Optional.empty()`):
```java
Optional<ProductDto> product = queryExecutor.queryForObject(sql, productRowMapper, productId);
```

---

## 5. Slow Queries & Connection Pool Starvation

### Symptom
Application response time degrades; logs show:
`WARN [data-access] SLOW QUERY detected: operation='...', executionTime=3450ms` followed by HikariCP `Connection is not available, request timed out after 30000ms`.

### Diagnosis
1. Check the executed SQL in the warning log.
2. Run `EXPLAIN ANALYZE <sql>` directly in the database to check for missing indexes or sequential table scans.
3. Check if external HTTP API calls are executing inside `@Transactional` methods, holding database connections open.

### Solution
- Add appropriate database indexes for filtered or sorted columns.
- Move external REST/gRPC calls outside `@Transactional` boundaries.
- Configure query timeouts via `ExecutionOptions.builder().timeout(Duration.ofSeconds(3)).build()`.
