# ADR-004: Ownership of Transaction Demarcation and Boundaries

## Status
Accepted

## Context
Transaction demarcation (`@Transactional`, isolation levels, propagation rules, rollback policies, distributed sagas) is fundamentally an application and domain concern. Domain business operations often span multiple repository operations (e.g., deducting inventory, recording an order, creating a payment reservation).

If the data access library were to manage or initiate transactions:
- It could prematurely commit a transaction before business validation is complete.
- It could mask rollback rules or interfere with outer service transaction propagation (e.g., `PROPAGATION_REQUIRED`, `REQUIRES_NEW`).
- It could cause unexpected nested transaction failures or lock escalations.

## Decision
The consuming service owns 100% of transaction boundaries and management:

1. The `data-access` library contains zero transaction demarcation annotations (`@Transactional`) and does not configure `PlatformTransactionManager`.
2. All library executors (`JdbcQueryExecutorImpl`, `JdbcUpdateExecutorImpl`, `JdbcBatchExecutorImpl`) interact with Spring JDBC through `JdbcTemplate`. Because `JdbcTemplate` inherently uses `DataSourceUtils.getConnection(DataSource)`, library operations automatically participate in any existing active transaction context managed by Spring's `TransactionInterceptor`.
3. If an uncaught `PlatformDataAccessException` or runtime exception propagates out of the executor, Spring's transaction manager automatically triggers rollback as defined by the service's transaction boundary.

## Consequences
### Positive
- Strict adherence to the Single Responsibility Principle: the library executes SQL; the service defines business transactional scope.
- Flawless rollback compatibility in integration tests and production services without manual commit/rollback plumbing.
- Complete support for declarative transactions (`@Transactional`), programmatic transactions (`TransactionTemplate`), and multi-phase commit/outbox patterns at the service layer.

### Negative
- Developers must remember to place `@Transactional` on their service methods when atomic multi-statement operations are required.
