# E-Commerce Data Access Capability Library

[![Java 25](https://img.shields.io/badge/Java-25-orange.svg)](https://openjdk.org/projects/jdk/25/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1.1-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Build](https://img.shields.io/badge/Build-Passing%20(87%20tests)-success.svg)]()
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)]()

A high-performance, write-safe, loosely-coupled, DTO-first data access capability library designed for modern e-commerce microservices and modular monoliths.

---

## 1. Architectural Philosophy & Boundaries

The `data-access` library follows a strict architectural contract separating infrastructure concerns from domain logic:

```
+-----------------------------------------------------------------------------------+
|                        CONSUMING SERVICE BOUNDARY                                 |
|                                                                                   |
|  - Owns DataSource, HikariCP pool sizing, database URLs, credentials, IAM auth    |
|  - Owns Spring JdbcTemplate bean configuration                                    |
|  - Owns Transaction boundaries (@Transactional, propagation, rollback rules)      |
|  - Owns Domain repositories, business invariants, domain models, entity schemas    |
+-----------------------------------------------------------------------------------+
                                          |
                                          v delegates to
+-----------------------------------------------------------------------------------+
|                         DATA ACCESS LIBRARY BOUNDARY                              |
|                                                                                   |
|  - DTO-First APIs (QueryResponse<T>, UpdateResponse, BatchResponse, PageResponse) |
|  - Generic database execution (JdbcQueryExecutor, JdbcUpdateExecutor, Batch)     |
|  - Dynamic Operation Resolver (Query, Update, Batch, Custom SPI handlers)         |
|  - Distributed Traceability (executionId, correlationId, ExecutionMetadata)       |
|  - Write-Safe Automatic Retries (Exponential/Fixed Backoff, Deadlock recovery)    |
|  - Dialect-Aware Pagination (PostgreSQL, MySQL, Oracle, H2 with sort sanitizing)  |
|  - AST Dynamic Filter Engine (12 operators, nested ALL/ANY, mandatory whitelist) |
|  - Decoupled Caching Coordinator (Bounded LRU, TTL, FAIL_OPEN / FAIL_CLOSED)      |
|  - Classified Exception Hierarchy & Sensitive Credential Masking                  |
|  - Non-intrusive Spring Boot Auto-Configuration (@ConditionalOnMissingBean)       |
+-----------------------------------------------------------------------------------+
```

---

## 2. Core Capabilities

- **DTO-First Public API Layer:** Strong contracts for all operations:
  - `QueryResponse<T>`: Result rows, count, execution metadata.
  - `UpdateResponse`: Rows affected, generated keys, execution metadata.
  - `BatchResponse`: Total modified rows, chunk-level batch counts, metadata.
  - `PageResponse<T>`: Content slice, page number, page size, total elements, total pages, navigation flags.
  - `CrudRequest<T, ID>` & `CrudResponse<T, ID>`: Standardized single-table CRUD operations.
  - `DataAccessErrorResponse`: Sanitized, safe error representation with zero credential leakage.
- **End-to-End Distributed Traceability:**
  - Unique `executionId` generated per operation invocation.
  - Optional `correlationId` passed from upstream distributed tracing or set via `DataAccessExecutionContext.setCorrelationId(...)`.
  - Every response DTO encapsulates `ExecutionMetadata` with execution ID, correlation ID, operation type, duration in milliseconds, affected row counts, and cache hit state.
- **High-Performance JDBC Facade:** Direct execution via Spring `JdbcTemplate` eliminating full-ORM memory bloat, dirty checking overhead, and N+1 query traps.
- **Write-Safe Retry Engine:** Transient network and deadlock failures are automatically retried for read queries. Mutations are **never** retried by default to prevent duplicate charges or double inventory deductions, unless explicitly permitted via `ExecutionOptions.builder().allowWriteRetry(true)`.
- **AST Filter Engine with Mandatory Whitelisting:** Compiles complex dynamic multi-criteria search filters into parameterized SQL clauses. Protects against SQL injection by requiring an immutable `FieldWhitelist` and using strict identifier validation.
- **Dialect-Aware Pagination:** Generates vendor-correct SQL (`LIMIT/OFFSET` for PostgreSQL, `LIMIT ?, ?` for MySQL, `OFFSET/FETCH` for Oracle) with sort column sanitization, maximum page size enforcement, and empty table zero-query optimization.
- **Decoupled Caching Layer:** `CacheCoordinator` with pluggable `CacheProvider` SPI. Comes with built-in thread-safe `LocalCacheProvider` and configurable resilience (`FAIL_OPEN` to prioritize availability, `FAIL_CLOSED` to protect databases from thundering herds).
- **Generic CRUD Executor:** `CrudExecutor<T, ID>` delivers single-table CRUD operations without ORM baggage, complete with generated key retrieval and optimistic locking version verification.
- **Structured Production Logging:** SLF4J parameterized logging with slow query warnings (>1000ms), retry logging, and automatic sanitization of sensitive keywords and credentials.
- **Selective Lombok Adoption:** Boilerplate reduced via `@Getter`, `@Setter`, `@Builder`, `@RequiredArgsConstructor`, and `@Slf4j` with zero runtime footprint (`compileOnly` & `annotationProcessor`).

---

## 3. Technology Stack

- **Java:** 25 (`jdk-25.0.4.1`)
- **Spring Boot:** 4.1.1 (Dependencies BOM)
- **Spring JDBC:** 7.0.9 (Core dependency)
- **Spring TX:** 7.0.9 (Core transaction abstraction)
- **SLF4J:** 2.0.17 (Structured logging facade)
- **HikariCP:** 7.0.2 (High-performance connection pooling, test & consuming service)
- **Database Support:** PostgreSQL 14+, MySQL 8.0+, Oracle 19c+, H2 (testing)
- **Testing:** JUnit 5.11+, AssertJ, Mockito
- **Build System:** Apache Maven 3.9.9 (Multi-module reactor parent, `jar` packaging)

---

## 4. Quickstart

### Step 1: Add Dependency
In consuming service `pom.xml`:
```xml
<dependencies>
    <dependency>
        <groupId>com.ecommerce.platform</groupId>
        <artifactId>data-access</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-jdbc</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
    </dependency>
</dependencies>
```

### Step 2: Configure Service DataSource & HikariCP
In consuming service `application.yml`:
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/orders_db
    username: ${DB_USER}
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20
      minimum-idle: 10
      connection-timeout: 30000
      leak-detection-threshold: 5000

data-access:
  dialect:
    database-type: postgres
  pagination:
    max-page-size: 100
  retry:
    max-attempts: 3
    backoff-type: exponential
  cache:
    fail-mode: FAIL_OPEN
```

---

## 5. Usage Examples

### 5.1 DTO-First Querying with Execution Metadata
```java
@Repository
@RequiredArgsConstructor
public class OrderRepositoryImpl implements OrderRepository {

    private final JdbcQueryExecutor queryExecutor;

    private static final RowMapper<OrderDto> ORDER_MAPPER = (rs, rowNum) -> new OrderDto(
            rs.getString("id"),
            rs.getString("customer_id"),
            rs.getDouble("total_amount"),
            rs.getString("status")
    );

    @Override
    public QueryResponse<OrderDto> findOrdersByCustomer(String customerId) {
        QueryRequest<OrderDto> request = QueryRequest.of(
                "SELECT id, customer_id, total_amount, status FROM orders WHERE customer_id = ?",
                List.of(customerId),
                ORDER_MAPPER
        );
        QueryResponse<OrderDto> response = queryExecutor.queryForResponse(request);
        log.info("Loaded {} orders in {} ms [execId={}]", 
                response.count(), 
                response.executionMetadata().durationMs(),
                response.executionMetadata().executionId());
        return response;
    }
}
```

### 5.2 Transaction Boundary in Service
```java
@Service
@RequiredArgsConstructor
public class OrderProcessingService {

    private final JdbcUpdateExecutor updateExecutor;

    @Transactional(rollbackFor = Exception.class)
    public void completeOrder(String orderId, double amount) {
        // Library executors seamlessly participate in the Spring @Transactional boundary
        updateExecutor.update("UPDATE orders SET status = 'COMPLETED' WHERE id = ?", orderId);
        updateExecutor.update("INSERT INTO audit_log (event, ref_id) VALUES ('ORDER_COMPLETED', ?)", orderId);
        // If an exception occurs, both updates are rolled back automatically!
    }
}
```

### 5.3 Dialect-Aware Pagination with PageResponse
```java
PageRequest pageRequest = PageRequest.of(0, 20, SortOrder.desc("created_at"));

PageResponse<OrderDto> page = paginationExecutor.paginateResponse(
        "SELECT id, customer_id, total_amount, status FROM orders WHERE customer_id = ?",
        pageRequest,
        ORDER_MAPPER
);

log.info("Page {} of {} (Total elements: {})", page.getPageNumber() + 1, page.getTotalPages(), page.getTotalElements());
```

### 5.4 Dynamic Filter Engine
```java
// Define allowed fields to prevent SQL injection and sensitive column exposure
FieldWhitelist whitelist = FieldWhitelist.of("status", "total_amount", "category");

// Build nested AST: status = 'ACTIVE' AND (total_amount >= 100 OR category = 'BOOKS')
FilterGroup filter = FilterGroup.all(
        FilterCriteria.of("status", FilterOperator.EQ, "ACTIVE"),
        FilterGroup.any(
                FilterCriteria.of("total_amount", FilterOperator.GTE, 100.0),
                FilterCriteria.of("category", FilterOperator.EQ, "BOOKS")
        )
);

FilterResult result = filterEngine.compile(filter, whitelist);
// result.whereClause() -> (status = ? AND (total_amount >= ? OR category = ?))
// result.parameters()  -> ["ACTIVE", 100.0, "BOOKS"]
```

### 5.5 Write-Safe Retry
```java
// Read query: automatically retried on transient deadlock or connection failure
OrderDto order = retryExecutor.execute(
        () -> queryExecutor.queryForObject("SELECT * FROM orders WHERE id = ?", ORDER_MAPPER, id).orElseThrow(),
        ExecutionOptions.builder().readOnly(true).build(),
        "fetch-order"
);

// Idempotent write: explicitly allowed to retry
UpdateResult update = retryExecutor.execute(
        () -> updateExecutor.update("UPDATE orders SET sync_status = 'SYNCED' WHERE id = ?", id),
        ExecutionOptions.builder().allowWriteRetry(true).build(),
        "sync-order-status"
);
```

---

## 6. Structured Logging Output

The library outputs structured, parameterized log events with zero credential leakage:

```log
2026-09-26 10:15:30.123 [main] INFO  c.e.p.d.o.LoggingDataAccessListener - Data access operation completed. operation=QUERY, executionId=a1b2c3d4-..., correlationId=corr-9876, durationMs=12, affectedRows=0
2026-09-26 10:15:30.456 [main] WARN  c.e.p.d.o.LoggingDataAccessListener - Retrying data access operation. operation=QUERY, executionId=a1b2c3d4-..., correlationId=corr-9876, attempt=1, error=Connection reset
2026-09-26 10:15:31.789 [main] WARN  c.e.p.d.o.LoggingDataAccessListener - SLOW QUERY detected. operation=QUERY, executionId=b2c3d4e5-..., correlationId=corr-5432, durationMs=2340, affectedRows=1000, resultSize=1000
```

---

## 7. Exception Hierarchy

```
DataAccessException (Base runtime exception)
 └── PlatformDataAccessException
      ├── QueryExecutionException / DataAccessQueryException
      │    └── InvalidQueryException
      ├── UpdateExecutionException / DataAccessConstraintException
      ├── BatchExecutionException
      ├── RetryExhaustedException / DataAccessRetryExhaustedException
      ├── DataAccessUnsafeWriteRetryException
      ├── InvalidFilterException / DataAccessFilterException
      ├── InvalidPaginationException / DataAccessPaginationException
      ├── UnsupportedDialectException / DataAccessDialectException
      ├── CacheException / DataAccessCacheException
      ├── DataAccessConnectionException
      ├── DataAccessTimeoutException
      ├── DataAccessMappingException
      └── DataAccessConfigurationException
```

---

## 8. Complete Documentation Index

### Architectural Documentation
- [Architecture Guide](docs/architecture.md) *(Includes all 9 Mermaid component, class, and sequence diagrams)*
- [Design Patterns](docs/design-patterns.md) *(Strategy, Resolver, Adapter, Builder, Composite, Template Method)*
- [API Design & Public Contracts](docs/api-design.md) *(DTO-first contracts, response wrappers, metadata)*
- [Configuration Reference](docs/configuration.md)
- [Database Dialects & Parameters](docs/database.md)
- [Transactions & Service Boundaries](docs/transactions.md)
- [Connection Pooling & HikariCP](docs/connection-pooling.md)
- [Automatic Retries & Write Safety](docs/retry.md)
- [Pagination & Sorting](docs/pagination.md)
- [Dynamic Filtering Engine](docs/filtering.md)
- [Caching Abstraction & Resilience](docs/caching.md)
- [Error Handling & Exceptions](docs/error-handling.md)
- [Extension Points & SPI](docs/extension-points.md)
- [Security & Defense-in-Depth](docs/security.md)
- [Observability & Lifecycle Hooks](docs/observability.md)
- [Testing Guide](docs/testing.md)
- [Operations Success/Failure Matrix](docs/success-failure-matrix.md)
- [Troubleshooting Guide](docs/troubleshooting.md)
- [Implementation Status Tracker](docs/implementation-status.md)
- [Changelog](docs/changelog.md)

### Architecture Decision Records (ADRs)
- [ADR-001: Boundary Separation](docs/adr/ADR-001-data-access-boundary.md)
- [ADR-002: Choice of JdbcTemplate](docs/adr/ADR-002-jdbctemplate.md)
- [ADR-003: Connection Pooling Ownership](docs/adr/ADR-003-connection-ownership.md)
- [ADR-004: Transaction Ownership](docs/adr/ADR-004-transaction-ownership.md)
- [ADR-005: Operation Resolver Strategy](docs/adr/ADR-005-resolver-strategy.md)
- [ADR-006: Write-Safe Retry Policy](docs/adr/ADR-006-retry-policy.md)
- [ADR-007: Pagination & Dialect](docs/adr/ADR-007-pagination-dialect.md)
- [ADR-008: Dynamic Filter Engine](docs/adr/ADR-008-filter-engine.md)
- [ADR-009: Caching Abstraction & Resilience](docs/adr/ADR-009-cache-abstraction.md)
- [ADR-010: Prohibition of Domain Repositories](docs/adr/ADR-010-no-domain-repositories.md)

---

## 9. Building & Testing

```powershell
# Run the complete test suite (87 tests) from repository root
.\mvnw.cmd -pl shared/common/data-access test

# Run with verbose output
.\mvnw.cmd -pl shared/common/data-access test -X

# Build library JAR
.\mvnw.cmd -pl shared/common/data-access package
```
All 87 tests pass with 100% success rate across all components.
