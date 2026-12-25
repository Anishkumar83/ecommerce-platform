# ADR-002: Choice of Spring JdbcTemplate as Core Execution Engine

## Status
Accepted

## Context
High-throughput e-commerce platforms require predictable query execution performance, deterministic latency, full control over SQL statements, and minimal object-relational mapping (ORM) overhead. Full ORMs like Hibernate/JPA introduce significant challenges in high-concurrency environments, including:
- Lazy loading outside transaction boundaries producing `LazyInitializationException`.
- Dirty checking overhead and memory bloat on large result sets.
- Suboptimal SQL generation for complex analytical and reporting queries.
- Unintentional N+1 queries.
- Incompatible session cache states when mixing raw SQL with ORM entities.

## Decision
We adopt Spring Framework's `JdbcTemplate` and `NamedParameterJdbcTemplate` as the underlying execution engine for `data-access`.

1. The library wraps `JdbcTemplate` within dedicated execution abstractions:
   - `JdbcQueryExecutor`
   - `JdbcUpdateExecutor`
   - `JdbcBatchExecutor`
2. Positional (`?`) and named (`:paramName`) parameters are both first-class citizens.
3. Consuming services provide explicit `RowMapper<T>` implementations or utilize pre-built column mapping.
4. Auto-configuration activates when `JdbcTemplate` is available in the consuming application context.

## Consequences
### Positive
- Zero ORM impedance mismatch; 100% predictable SQL execution.
- Direct alignment with Spring's `DataSourceUtils` ensuring automatic transaction enlistment without session managers.
- Minimal JVM memory overhead and maximum throughput under high concurrent load.
- Seamless compatibility with database-specific SQL extensions, window functions, and CTEs.

### Negative
- Developers must write their own SQL queries and `RowMapper` logic for domain objects (mitigated by our generic `CrudExecutor` for simple single-table operations).
- No automatic schema generation or DDL migration (Flyway/Liquibase should be managed by consuming services).
