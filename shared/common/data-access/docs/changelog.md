# Changelog

All notable changes to the `data-access` capability library are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0-SNAPSHOT] - 2026-09-26

### Added
- **Java 25 & Spring Boot 4.1.1 Baseline:** Configured toolchain for JDK 25 and modern Spring Boot auto-configuration.
- **DTO-First Public API Layer:**
  - `QueryResponse<T>` encapsulating result rows, count, and `ExecutionMetadata`.
  - `UpdateResponse` encapsulating affected row count, generated key, and `ExecutionMetadata`.
  - `BatchResponse` encapsulating total modified rows, chunk-level batch counts, and `ExecutionMetadata`.
  - `PageResponse<T>` encapsulating page slice, total elements, page size, total pages, and navigation flags.
  - `SortRequest` and `FilterRequest` typed specification DTOs.
  - `CrudRequest<T, ID>` and `CrudResponse<T, ID>` standardized CRUD requests and responses.
  - `DataAccessErrorResponse` standardized sanitized error response DTO for zero credential leakage.
- **End-to-End Distributed Traceability:**
  - `executionId` unique operation identifier generated per execution.
  - `correlationId` distributed tracing identifier with thread-local propagation via `DataAccessExecutionContext.setCorrelationId(...)` and `DataAccessExecutionContext.clear()`.
  - `ExecutionMetadata` linking execution metrics (duration in ms, affected rows, database type, cache hit, retry count) to every response.
- **Structured Production Logging:**
  - `LoggingDataAccessListener` with parameterized SLF4J logging.
  - Slow query alerts for queries taking longer than 1000ms (`WARN` level).
  - Retry attempt and failure logging.
  - Strict parameter and credential sanitization (never logs raw parameter values or secrets).
- **Core Execution Abstractions:**
  - `JdbcQueryExecutor` and implementation supporting positional and named parameters, timeouts, fetch sizes, row mapping, and DTO-first `queryForResponse`.
  - `JdbcUpdateExecutor` supporting single/named updates, expected affected row checks, generated primary key retrieval, and DTO-first `executeUpdate`.
  - `JdbcBatchExecutor` supporting chunked batch execution (default 500 rows/chunk) and DTO-first `executeBatchResponse`.
- **Operation Resolver:**
  - `JdbcOperationResolver` and `JdbcOperationHandler` SPI supporting `QUERY`, `UPDATE`, `BATCH`, and custom service-defined operations.
- **Write-Safe Retry Engine:**
  - `RetryExecutor` with pluggable `FixedBackoffStrategy` and `ExponentialBackoffStrategy`.
  - Automatic retry for read operations on classified transient errors (deadlocks, connection drops).
  - Write safety guard: mutation retries are prohibited by default unless `options.allowWriteRetry` is explicitly set to `true`.
- **Dialect Abstraction:**
  - `DatabaseDialect` interface with support for PostgreSQL (`LIMIT/OFFSET`), MySQL (backticks, `LIMIT ?, ?`), and Oracle (`OFFSET/FETCH`).
  - `DialectResolver` supporting auto-detection via `DataSource` metadata or configuration property override.
- **Dialect-Aware Pagination:**
  - `PaginationExecutor` providing `PageRequest` validation, `PageResult` slicing, `PageResponse<T>` generation, empty table optimization, and sort column injection sanitization.
- **AST Filter Engine:**
  - `FilterEngine` supporting 12 relational operators (`EQ`, `NE`, `GT`, `GTE`, `LT`, `LTE`, `LIKE`, `IN`, `NOT_IN`, `IS_NULL`, `IS_NOT_NULL`, `BETWEEN`).
  - Arbitrary recursive boolean grouping (`ALL` / `ANY`).
  - Mandatory `FieldWhitelist` enforcement to prevent SQL injection and sensitive column access.
  - Safe empty `IN` list compilation to `(1 = 0)`.
- **Fault-Tolerant Caching:**
  - `CacheCoordinator` with `CacheProvider` SPI.
  - Built-in `LocalCacheProvider` providing bounded LRU caching with per-entry TTL.
  - Resilient `FailMode` (`FAIL_OPEN` vs `FAIL_CLOSED`).
  - Mutation invalidation via `invalidateOnMutation(...)` and `bypassCache` option.
- **Generic CRUD Executor:**
  - `CrudExecutor<T, ID>` supporting single-table CRUD operations, custom ID column extraction, optimistic locking with version checking, and `execute(CrudRequest)`.
- **Refined & Aligned Exception Hierarchy:**
  - `DataAccessException` root runtime exception.
  - `PlatformDataAccessException` and specialized subclasses: `QueryExecutionException`, `UpdateExecutionException`, `BatchExecutionException`, `RetryExhaustedException`, `InvalidQueryException`, `InvalidFilterException`, `InvalidPaginationException`, `UnsupportedDialectException`, `CacheException`, `DataAccessUnsafeWriteRetryException`.
  - `ExceptionClassifier` evaluating SQLState codes and Spring transient exceptions.
  - Automatic masking of passwords, secrets, and auth tokens in exception messages.
- **Selective Lombok Adoption:**
  - Added Lombok (`compileOnly` & `annotationProcessor`) for `@Getter`, `@Setter`, `@Builder`, `@RequiredArgsConstructor`, and `@Slf4j`.
- **Spring Boot Auto-Configuration:**
  - `DataAccessAutoConfiguration` enabling zero-configuration bean wiring when `JdbcTemplate` is available.
  - Full `@ConditionalOnMissingBean` coverage allowing consuming applications to override every library component.
- **Comprehensive Verification Suite:**
  - 84 automated tests (unit + Spring integration with H2) covering all features, DTO-first contracts, traceability, structured logging, typed exceptions, and Spring `@Transactional` commit/rollback semantics.
- **Architecture & Technical Documentation:**
  - 10 Architecture Decision Records (ADR-001 through ADR-010).
  - 19 comprehensive Markdown documentation guides in `docs/` and `README.md`.
