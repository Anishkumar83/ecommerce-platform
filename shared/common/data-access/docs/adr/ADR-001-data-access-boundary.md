# ADR-001: Separation of Data Access Library Boundary vs Consuming Service Boundary

## Status
Accepted

## Context
In a modular microservices or modular monolith e-commerce platform, multiple services need robust, reliable, and observable database access. A common architectural failure is creating a shared library that attempts to manage database configurations, connections, transactions, and domain logic, leading to rigid coupling, version lock-in, and unpredictable transaction rollbacks across microservice boundaries.

We need a clear architectural contract defining what belongs in the shared `data-access` library versus what must strictly remain in the consuming service (e.g., Order Service, Inventory Service, Catalog Service).

## Decision
We enforce a strict boundary between library and consuming service:

1. **Consuming Service Ownership:**
   - DataSource configuration and lifecycle.
   - Connection pool settings (HikariCP pool size, leak detection, connection timeouts).
   - Database credentials, secrets management, and connection URLs.
   - `JdbcTemplate` configuration and transaction manager (`DataSourceTransactionManager`).
   - Transaction boundaries via `@Transactional` or programmatic transactions.
   - Domain models, repositories, business invariants, and semantic SQL meaning.

2. **Library Ownership:**
   - Generic database execution (`JdbcQueryExecutor`, `JdbcUpdateExecutor`, `JdbcBatchExecutor`).
   - Operation dispatching via `JdbcOperationResolver`.
   - Automatic classification and translation of SQL errors into a structured exception hierarchy.
   - Write-safe retry engine and exponential/fixed backoff strategies.
   - Dialect-aware pagination and count calculation.
   - Type-safe, SQL-injection safe AST dynamic filter engine with mandatory field whitelisting.
   - Resilient caching coordinator with fail-open and fail-closed policies.
   - Execution lifecycle observability and sensitive parameter masking.

## Consequences
### Positive
- Consuming services retain 100% control over database connection topology, multi-tenancy, credentials, and transactions.
- Zero risk of cross-service coupling or library-induced transaction deadlocks.
- Library remains reusable across relational databases (PostgreSQL, MySQL, Oracle, H2) without assuming infrastructure setups.
- Highly testable using standard Spring Boot test harnesses (`ApplicationContextRunner`, `@SpringBootTest`).

### Negative
- Consuming services must provide their own `DataSource` and `JdbcTemplate` bean definitions (or rely on Spring Boot's auto-configuration).
- Domain repositories cannot simply be inherited from a pre-canned library class; repositories must be authored by services delegating to the library's executors.
