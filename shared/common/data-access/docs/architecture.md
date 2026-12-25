# Data Access Capability Library - Architecture Guide

## Overview

The `data-access` library provides high-performance, robust, and observable relational database capabilities for e-commerce microservices and modular monolith applications. Designed for Java 25 and Spring Boot 4.x, it wraps Spring JDBC (`JdbcTemplate`) to deliver structured query execution, write-safe retries, dynamic filter compilation, dialect-aware pagination, and fault-tolerant caching without imposing domain opinions or usurping application connection and transaction boundaries.

---

## 1. Architectural Boundary Contract

```
+-------------------------------------------------------------------------------+
|                        CONSUMING SERVICE BOUNDARY                             |
|                                                                               |
|  - Domain Repositories (e.g. OrderRepository, CatalogRepository)              |
|  - Domain Entities, DTOs & Business Invariants                                |
|  - Transaction Management (@Transactional / TransactionTemplate)              |
|  - DataSource Configuration (HikariCP, URLs, Credentials, IAM Auth)           |
|  - Spring JdbcTemplate Bean Configuration                                     |
+-------------------------------------------------------------------------------+
                                      |
                                      v calls
+-------------------------------------------------------------------------------+
|                         DATA ACCESS LIBRARY BOUNDARY                          |
|                                                                               |
|  +--------------------+  +--------------------+  +-------------------------+  |
|  |   JDBC Executors   |  | Operation Resolver |  | Write-Safe Retry Engine |  |
|  |  (Query/Upd/Batch) |  |   (Handler SPI)    |  |  (Exp/Fixed Backoff)    |  |
|  +--------------------+  +--------------------+  +-------------------------+  |
|  +--------------------+  +--------------------+  +-------------------------+  |
|  | Pagination Engine  |  |  Filter AST Engine |  |   Resilient Caching     |  |
|  |  (Dialect Quoting) |  | (12 Ops/Whitelist) |  | (Fail-Open/Fail-Closed) |  |
|  +--------------------+  +--------------------+  +-------------------------+  |
|  +--------------------+  +--------------------+  +-------------------------+  |
|  | Dialect Resolvers  |  | Observability/Logs |  |   Exception Hierarchy   |  |
|  | (PG, MySQL, Oracle)|  | (Masking/Metrics)  |  |   & Error Classifier    |  |
|  +--------------------+  +--------------------+  +-------------------------+  |
+-------------------------------------------------------------------------------+
```

---

## 2. Core Architecture Diagrams (Mermaid)

### Diagram 1: Component Diagram

```mermaid
flowchart TD
    subgraph ConsumingApp["Consuming Service"]
        Service["OrderService / CatalogService"]
        Repo["Domain Repository"]
        AppDS["DataSource / HikariCP"]
        AppTx["PlatformTransactionManager"]
        AppJdbc["JdbcTemplate"]
    end

    subgraph DataAccessLib["data-access Library"]
        Resolver["JdbcOperationResolver"]
        QExec["JdbcQueryExecutor"]
        UExec["JdbcUpdateExecutor"]
        BExec["JdbcBatchExecutor"]
        Retry["RetryExecutor"]
        Cache["CacheCoordinator"]
        Pag["PaginationExecutor"]
        Filt["FilterEngine"]
        Dialect["DatabaseDialect"]
        Obs["DataAccessListener"]
        Exc["ExceptionClassifier"]
    end

    Service -->|demarcates tx| AppTx
    Service -->|business logic| Repo
    Repo -->|uses| QExec
    Repo -->|uses| UExec
    Repo -->|uses| BExec
    Repo -->|uses| Pag
    Repo -->|uses| Filt
    Repo -->|uses| Cache
    Repo -->|resolves| Resolver

    QExec --> AppJdbc
    UExec --> AppJdbc
    BExec --> AppJdbc

    QExec --> Obs
    UExec --> Obs
    BExec --> Obs

    QExec --> Exc
    UExec --> Exc
    BExec --> Exc

    Pag --> QExec
    Pag --> Dialect
    Retry --> Obs
    Retry --> Exc
    Cache --> Obs

    AppJdbc --> AppDS
    AppTx --> AppDS
```

---

### Diagram 2: Class Diagram

```mermaid
classDiagram
    class ExecutionOptions {
        +Duration timeout
        +int fetchSize
        +int maxRows
        +boolean readOnly
        +boolean allowWriteRetry
        +boolean bypassCache
        +Duration cacheTtl
        +Map attributes
    }

    class QueryRequest {
        +String sql
        +List positionalParams
        +Map namedParams
        +ExpectedRows expectedRows
        +ExecutionOptions options
    }

    class QueryResponse~T~ {
        +List~T~ data
        +int count
        +ExecutionMetadata executionMetadata
        +hasData() boolean
    }

    class UpdateRequest {
        +String sql
        +List positionalParams
        +Map namedParams
        +Integer expectedRowsAffected
        +ExecutionOptions options
    }

    class UpdateResponse {
        +int affectedRows
        +Optional generatedKey
        +ExecutionMetadata executionMetadata
    }

    class BatchResponse {
        +long totalModifiedRows
        +int[] batchCounts
        +ExecutionMetadata executionMetadata
    }

    class PageResponse~T~ {
        +List~T~ content
        +int page
        +int size
        +long totalElements
        +int totalPages
        +ExecutionMetadata executionMetadata
    }

    class ExecutionMetadata {
        +String executionId
        +String correlationId
        +String operationType
        +long durationMs
        +int retryCount
        +String databaseType
        +long affectedRows
        +boolean cached
    }

    class UpdateResult {
        +int rowsAffected
        +Optional generatedKey
    }

    class JdbcQueryExecutor {
        <<interface>>
        +query(QueryRequest) List
        +queryForResponse(QueryRequest) QueryResponse
        +queryForOptional(QueryRequest) Optional
        +queryForObject(QueryRequest) Object
    }

    class JdbcUpdateExecutor {
        <<interface>>
        +executeUpdate(UpdateRequest) UpdateResponse
        +update(UpdateRequest) UpdateResult
    }

    class JdbcBatchExecutor {
        <<interface>>
        +executeBatchResponse(BatchRequest) BatchResponse
        +executeBatch(BatchRequest) BatchResult
    }

    class DatabaseDialect {
        <<interface>>
        +getDatabaseProductName() String
        +paginate(String, int, int) String
        +count(String) String
        +quoteIdentifier(String) String
    }

    class FilterEngine {
        +compile(FilterGroup, FieldWhitelist) FilterResult
    }

    class CacheCoordinator {
        +getOrLoad(String, CachePolicy, Supplier) Object
        +invalidateOnMutation(String, Runnable)
    }

    class RetryExecutor {
        +execute(Supplier, ExecutionOptions, String) Object
    }

    JdbcQueryExecutor <|.. JdbcQueryExecutorImpl
    JdbcUpdateExecutor <|.. JdbcUpdateExecutorImpl
    JdbcBatchExecutor <|.. JdbcBatchExecutorImpl
    DatabaseDialect <|.. PostgresDialect
    DatabaseDialect <|.. MySqlDialect
    DatabaseDialect <|.. OracleDialect
```

---

### Diagram 3: Query Execution Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Service as Domain Service
    participant QExec as JdbcQueryExecutorImpl
    participant Obs as DataAccessListener
    participant Jdbc as JdbcTemplate
    participant Exc as ExceptionClassifier
    participant DB as Relational Database

    Service->>QExec: query(QueryRequest, RowMapper)
    QExec->>Obs: onExecutionStart(ExecutionContext)
    QExec->>Jdbc: applyQueryTimeout & fetchSize
    alt Positional Parameters
        QExec->>Jdbc: query(sql, PreparedStatementSetter, ResultSetExtractor)
    else Named Parameters
        QExec->>Jdbc: NamedParameterJdbcTemplate.query(sql, paramMap, RowMapper)
    end
    Jdbc->>DB: Execute SQL with Bound Parameters
    alt Query Succeeded
        DB-->>Jdbc: ResultSet Rows
        Jdbc-->>QExec: Mapped Entities List
        QExec->>Obs: onExecutionSuccess(ExecutionContext, ExecutionResult)
        QExec-->>Service: List of Entities
    else Database Error / SQLException
        DB-->>Jdbc: SQLException
        Jdbc-->>QExec: Spring DataAccessException
        QExec->>Exc: classify(exception, sql)
        Exc-->>QExec: PlatformDataAccessException (Sanitized)
        QExec->>Obs: onExecutionFailure(ExecutionContext, Exception)
        QExec-->>Service: throw PlatformDataAccessException
    end
```

---

### Diagram 4: Update Execution Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Service as Domain Service
    participant UExec as JdbcUpdateExecutorImpl
    participant Obs as DataAccessListener
    participant Jdbc as JdbcTemplate
    participant Exc as ExceptionClassifier
    participant DB as Relational Database

    Service->>UExec: update(UpdateRequest)
    UExec->>Obs: onExecutionStart(ExecutionContext)
    alt Standard Update
        UExec->>Jdbc: update(sql, params)
        Jdbc->>DB: Execute UPDATE / DELETE / INSERT
        DB-->>Jdbc: Rows Affected count
    else Generated Keys Insertion
        UExec->>Jdbc: update(PreparedStatementCreator, KeyHolder)
        Jdbc->>DB: Execute INSERT ... RETURNING id
        DB-->>Jdbc: Rows Affected + Generated Key
    end
    alt Affected Rows Match Expected (or no expectation set)
        UExec->>Obs: onExecutionSuccess(ExecutionContext, ExecutionResult)
        UExec-->>Service: UpdateResult(rowsAffected, key)
    else Row Count Mismatch (e.g. Expected 1, Got 0)
        UExec->>Obs: onExecutionFailure(ExecutionContext, DataAccessRowCountMismatchException)
        UExec-->>Service: throw DataAccessRowCountMismatchException
    else SQL Constraint Violation
        DB-->>Jdbc: SQLException (Unique Constraint / Foreign Key)
        Jdbc-->>UExec: DataIntegrityViolationException
        UExec->>Exc: classify(exception, sql)
        Exc-->>UExec: DataAccessConstraintException
        UExec->>Obs: onExecutionFailure(ExecutionContext, Exception)
        UExec-->>Service: throw DataAccessConstraintException
    end
```

---

### Diagram 5: Retry Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Caller as Application Caller
    participant Retry as RetryExecutor
    participant Classifier as ExceptionClassifier
    participant Backoff as BackoffStrategy
    participant Action as Database Action (Supplier)
    participant Obs as DataAccessListener

    Caller->>Retry: execute(action, options, operationName)
    loop Attempt 1 to maxAttempts
        Retry->>Action: invoke action.get()
        alt Success
            Action-->>Retry: Result
            Retry-->>Caller: Result
        else Throws Exception
            Action-->>Retry: Exception e
            Retry->>Classifier: isRetryable(e)
            alt Non-Retryable Exception
                Classifier-->>Retry: false
                Retry-->>Caller: rethrow original Exception immediately
            else Transient Exception (Deadlock, Connection Dropped)
                Classifier-->>Retry: true
                alt Is Mutation AND allowWriteRetry == false
                    Retry-->>Caller: throw DataAccessUnsafeWriteRetryException (Write Safety Abort!)
                else Is Read OR allowWriteRetry == true
                    alt attempts < maxAttempts
                        Retry->>Backoff: calculateDelay(attempt)
                        Backoff-->>Retry: delayDuration
                        Retry->>Obs: onRetryAttempt(ExecutionContext, attempt, delay)
                        Retry->>Retry: Thread.sleep(delay)
                    else attempts == maxAttempts
                        Retry-->>Caller: throw DataAccessRetryExhaustedException(attempts, totalDuration, cause)
                    end
                end
            end
        end
    end
```

---

### Diagram 6: Cache Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Caller as Repository / Service
    participant Cache as CacheCoordinator
    participant Provider as CacheProvider
    participant DB as Database Supplier

    Caller->>Cache: getOrLoad(key, policy, dbSupplier)
    alt bypassCache == true OR policy.enabled == false
        Cache->>DB: dbSupplier.get()
        DB-->>Cache: Fresh Entity
        Cache-->>Caller: Fresh Entity
    else Cache Active
        Cache->>Provider: get(key)
        alt Cache Hit
            Provider-->>Cache: Cached Entity
            Cache-->>Caller: Cached Entity
        else Cache Miss
            Provider-->>Cache: Optional.empty()
            Cache->>DB: dbSupplier.get()
            DB-->>Cache: Fresh Entity
            Cache->>Provider: put(key, freshEntity, ttl)
            Cache-->>Caller: Fresh Entity
        else Cache Provider Throws Exception
            Provider-->>Cache: Error (Timeout / Connection Refused)
            alt FailMode == FAIL_OPEN
                Cache->>Cache: Log warning & continue
                Cache->>DB: Fallback to dbSupplier.get()
                DB-->>Cache: Fresh Entity from DB
                Cache-->>Caller: Fresh Entity
            else FailMode == FAIL_CLOSED
                Cache-->>Caller: throw DataAccessCacheException (Prevent DB Overload)
            end
        end
    end
```

---

### Diagram 7: Pagination Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Client as Consuming Service
    participant Pag as PaginationExecutorImpl
    participant Dialect as DatabaseDialect
    participant QExec as JdbcQueryExecutor

    Client->>Pag: paginate(baseSql, params, pageRequest, rowMapper)
    Pag->>Pag: validate pageRequest (page >= 0, size <= maxPageSize)
    Pag->>Pag: sanitize & validate sort fields via SqlSanitizer
    Pag->>Dialect: count(baseSql)
    Dialect-->>Pag: countSql: "SELECT COUNT(*) FROM (...)"
    Pag->>QExec: queryForObject(countSql, Long.class)
    QExec-->>Pag: totalElements
    alt totalElements == 0 (Empty Table Optimization)
        Pag-->>Client: PageResult.empty(pageRequest)
    else totalElements > 0
        Pag->>Dialect: paginate(baseSql, offset, size)
        Dialect-->>Pag: pagedSql: "... LIMIT ? OFFSET ?"
        Pag->>QExec: query(pagedSql, params + [size, offset], rowMapper)
        QExec-->>Pag: List<T> slice
        Pag-->>Client: PageResult(content, pageRequest, totalElements)
    end
```

---

### Diagram 8: Filter Engine Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Caller as Service Query Builder
    participant Engine as FilterEngine
    participant Whitelist as FieldWhitelist
    participant Sanitizer as SqlSanitizer

    Caller->>Engine: compile(FilterGroup, FieldWhitelist)
    loop For each FilterCriteria in Group
        Engine->>Whitelist: isWhitelisted(criteria.field())
        alt Field Not Whitelisted
            Whitelist-->>Engine: false
            Engine-->>Caller: throw DataAccessValidationException("Field not whitelisted")
        else Field Whitelisted
            Whitelist-->>Engine: true
            Engine->>Sanitizer: validateIdentifier(criteria.field())
            Sanitizer-->>Engine: cleanColumnName
            Engine->>Engine: compileOperator(op, cleanColumnName, value)
            Engine->>Engine: extract positional parameter to List<Object>
        end
    end
    Engine->>Engine: join predicates with AND / OR (ALL / ANY)
    Engine-->>Caller: FilterResult(whereSql, List<Object> params)
```

---

### Diagram 9: Extension Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor App as Consuming Application
    participant Context as Spring ApplicationContext
    participant Resolver as JdbcOperationResolver
    participant CustomHandler as CustomStoredProcHandler
    participant DefaultHandler as QueryOperationHandler

    App->>Context: Declare @Bean CustomStoredProcHandler
    Context->>Resolver: Inject List<JdbcOperationHandler> into Resolver
    App->>Resolver: dispatch(OperationType.PROCEDURE, request, options)
    Resolver->>Resolver: iterate handlers to find handler.supports(PROCEDURE)
    Resolver->>CustomHandler: handle(request, options)
    CustomHandler-->>Resolver: CustomResult
    Resolver-->>App: CustomResult
```

---

## 3. Technology Stack & Compatibility

| Component | Target Version | Rationale |
| :--- | :--- | :--- |
| **Java** | 25 (`jdk-25.0.4.1`) | Virtual threads ready, immutable records, pattern matching |
| **Spring Boot** | 4.1.1 | Modern Spring framework baseline, modular auto-configuration |
| **Spring JDBC** | 7.0.9 (from BOM) | Direct `JdbcTemplate` & `NamedParameterJdbcTemplate` support |
| **HikariCP** | 7.0.2 (from Starter)| Ultra-fast, zero-overhead production connection pooling |
| **PostgreSQL** | 42.7.5 | Primary enterprise relational database engine |
| **H2 Database** | 2.3.232 | In-memory integration testing engine |
| **JUnit 5** | 5.11+ | Modern test platform |
| **Gradle** | 9.7 (Groovy DSL) | Clean modular build, Java 25 toolchain integration |
