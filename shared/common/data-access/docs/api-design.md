# API Design & Public Contract Guide

This guide documents the public programming interface of the `data-access` library, detailing core interfaces, data structures, invariants, DTO-first response contracts, and concurrency guarantees.

---

## 1. Concurrency & Thread-Safety Guarantees

All public interfaces and execution engines provided by `data-access` are **stateless and strictly thread-safe**:
- `JdbcQueryExecutor`, `JdbcUpdateExecutor`, `JdbcBatchExecutor`, `CrudExecutor`: Thread-safe; safely shared across concurrent worker threads or virtual threads.
- `FilterEngine`, `PaginationExecutor`, `RetryExecutor`, `CacheCoordinator`: Thread-safe; internal state is either immutable or guarded by thread-safe concurrent structures (`ConcurrentHashMap`, bounded LRU eviction locks).
- `QueryRequest`, `UpdateRequest`, `BatchRequest`, `ExecutionOptions`, `PageRequest`, `PageResult`, `QueryResponse`, `UpdateResponse`, `BatchResponse`, `PageResponse`, `CrudResponse`, `ExecutionMetadata`: Immutable Java records or thread-safe POJOs; fully safe for publication across thread boundaries.

---

## 2. Core Execution Interfaces & DTO-First Methods

### 2.1 `JdbcQueryExecutor`
Package: `com.ecommerce.platform.data.jdbc.query`

```java
public interface JdbcQueryExecutor {
    // DTO-First Response Contract
    <T> QueryResponse<T> queryForResponse(QueryRequest<T> request);

    // Core Query Execution
    <T> List<T> query(QueryRequest<T> request);
    <T> Optional<T> queryForOptional(QueryRequest<T> request);
    <T> T queryForObject(QueryRequest<T> request);

    // Convenience Positional Overloads
    <T> List<T> queryForList(String sql, RowMapper<T> mapper, Object... params);
    <T> Optional<T> queryForOptional(String sql, RowMapper<T> mapper, Object... params);
    <T> T queryForObject(String sql, RowMapper<T> mapper, Object... params);

    // Convenience Named Overloads
    <T> List<T> queryForList(String sql, Map<String, Object> params, RowMapper<T> mapper);
    <T> Optional<T> queryForOptional(String sql, Map<String, Object> params, RowMapper<T> mapper);
    <T> T queryForObject(String sql, Map<String, Object> params, RowMapper<T> mapper);

    // Raw Map Queries
    List<Map<String, Object>> queryForList(String sql, Object... params);
    List<Map<String, Object>> queryForList(String sql, Map<String, Object> params);
    Map<String, Object> queryForMap(String sql, Object... params);
    Map<String, Object> queryForMap(QueryRequest<?> request);
}
```
- **Behavior:**
  - `queryForResponse(QueryRequest<T>)`: Returns `QueryResponse<T>` containing `List<T> data`, row count, and `ExecutionMetadata` (duration, executionId, correlationId).
  - `queryForObject(...)`: Validates cardinality according to `ExpectedRows` policy. Throws `DataAccessQueryException` on mismatch.
  - Automatically applies per-operation timeouts configured via `request.getOptions()`.

### 2.2 `JdbcUpdateExecutor`
Package: `com.ecommerce.platform.data.jdbc.update`

```java
public interface JdbcUpdateExecutor {
    // DTO-First Response Contract
    UpdateResponse executeUpdate(UpdateRequest request);

    // Core Update Execution
    UpdateResult update(UpdateRequest request);
    int update(String sql, Object... params);
    int update(String sql, Map<String, Object> params);
    int update(String sql, List<Object> params);
}
```
- **Behavior:**
  - `executeUpdate(UpdateRequest)`: Returns `UpdateResponse` containing affected row count, optional generated primary key, and `ExecutionMetadata`.
  - Validates `expectedAffectedRows` if configured on `UpdateRequest`. Throws `DataAccessConstraintException` if actual rows modified do not match.

### 2.3 `JdbcBatchExecutor`
Package: `com.ecommerce.platform.data.jdbc.batch`

```java
public interface JdbcBatchExecutor {
    // DTO-First Response Contract
    BatchResponse executeBatchResponse(BatchRequest request);

    // Core Batch Execution
    BatchResult executeBatch(BatchRequest request);
    int[] executeBatch(String sql, List<Object[]> batchArgs);
    int[] executeBatch(String sql, List<Object[]> batchArgs, int chunkSize);
    int[] executeBatchNamed(String sql, List<Map<String, Object>> batchValues);
    int[] executeBatchNamed(String sql, List<Map<String, Object>> batchValues, int chunkSize);
}
```
- **Behavior:**
  - `executeBatchResponse(BatchRequest)`: Returns `BatchResponse` containing total modified rows, individual chunk-level batch counts, and `ExecutionMetadata`.
  - Automatically breaks large batch sets into chunks defined by `batchSize` (default: 500) to protect database memory and connection pools.

### 2.4 `PaginationExecutor`
Package: `com.ecommerce.platform.data.pagination`

```java
public interface PaginationExecutor {
    // DTO-First Response Contract
    <T> PageResponse<T> paginateResponse(String baseSql, PageRequest pageRequest, RowMapper<T> mapper);
    <T> PageResponse<T> paginateResponse(String baseSql, Map<String, Object> namedParams, PageRequest pageRequest, RowMapper<T> mapper);

    // Core Pagination Execution
    <T> PageResult<T> paginate(String baseSql, PageRequest pageRequest, RowMapper<T> mapper);
    <T> PageResult<T> paginate(String baseSql, List<Object> positionalParams, PageRequest pageRequest, RowMapper<T> mapper);
    <T> PageResult<T> paginate(String baseSql, Map<String, Object> namedParams, PageRequest pageRequest, RowMapper<T> mapper);
}
```
- **Behavior:**
  - Generates vendor-specific pagination queries via the configured `DatabaseDialect`.
  - Enforces `max-page-size` (default: 100).
  - Empty table optimization: If count query returns 0, returns empty `PageResponse` without executing the data query.
  - Sanitizes sort properties against SQL injection.

### 2.5 `CrudExecutor<T, ID>`
Package: `com.ecommerce.platform.data.jdbc.crud`

```java
public interface CrudExecutor<T, ID> {
    // DTO-First Operation Contract
    CrudResponse<T, ID> execute(CrudRequest<T, ID> request);

    // Core CRUD Methods
    ID create(T entity, TableMetadata<T, ID> metadata, ExecutionOptions options);
    default ID create(T entity, TableMetadata<T, ID> metadata);
    Optional<T> findById(ID id, TableMetadata<T, ID> metadata, ExecutionOptions options);
    default Optional<T> findById(ID id, TableMetadata<T, ID> metadata);
    int update(T entity, TableMetadata<T, ID> metadata, boolean optimisticLock, ExecutionOptions options);
    default int update(T entity, TableMetadata<T, ID> metadata, boolean optimisticLock);
    int deleteById(ID id, TableMetadata<T, ID> metadata, ExecutionOptions options);
    default int deleteById(ID id, TableMetadata<T, ID> metadata);
}
```

---

## 3. DTO-First Response & Request Models

### 3.1 `QueryResponse<T>`
```java
public record QueryResponse<T>(
    List<T> data,
    int count,
    ExecutionMetadata executionMetadata
) implements Serializable
```
- Accessors: `data()`, `getData()`, `count()`, `getCount()`, `executionMetadata()`, `getExecutionMetadata()`, `hasData()`, `isEmpty()`, `first()`, `isSuccess()`.

### 3.2 `UpdateResponse`
```java
public record UpdateResponse(
    int affectedRows,
    Optional<Object> generatedKey,
    ExecutionMetadata executionMetadata
) implements Serializable
```
- Accessors: `affectedRows()`, `getAffectedRows()`, `getRowsAffected()`, `generatedKey()`, `getGeneratedKey()`, `getGeneratedKeys()`, `executionMetadata()`, `isUpdated()`, `isSuccess()`.

### 3.3 `BatchResponse`
```java
public record BatchResponse(
    long totalModifiedRows,
    int[] batchCounts,
    ExecutionMetadata executionMetadata
) implements Serializable
```
- Accessors: `totalModifiedRows()`, `getTotalModifiedRows()`, `getTotalUpdated()`, `getBatchCounts()`, `executionMetadata()`, `isSuccess()`.

### 3.4 `PageResponse<T>`
```java
public record PageResponse<T>(
    List<T> content,
    int page,
    int size,
    long totalElements,
    int totalPages,
    ExecutionMetadata executionMetadata
) implements Serializable
```
- Accessors: `content()`, `getContent()`, `page()`, `getPage()`, `getPageNumber()`, `size()`, `getSize()`, `getPageSize()`, `totalElements()`, `getTotalElements()`, `totalPages()`, `getTotalPages()`, `hasNext()`, `hasPrevious()`, `isEmpty()`.

### 3.5 `ExecutionMetadata`
```java
public record ExecutionMetadata(
    String executionId,
    String correlationId,
    String operationType,
    long durationMs,
    int retryCount,
    String databaseType,
    long affectedRows,
    boolean cached
) implements Serializable
```
- Accessors: `executionId()`, `getExecutionId()`, `correlationId()`, `getCorrelationId()`, `operationType()`, `getOperationType()`, `getOperation()`, `durationMs()`, `getDurationMs()`, `getDuration()`, `retryCount()`, `getRetryCount()`, `databaseType()`, `getDatabaseType()`, `affectedRows()`, `getAffectedRows()`, `cached()`, `isCached()`, `isSuccess()`.

### 3.6 `DataAccessErrorResponse`
```java
public record DataAccessErrorResponse(
    String errorCode,
    String message,
    String executionId,
    String correlationId,
    String operation,
    Instant timestamp,
    boolean retryable
) implements Serializable
```
- Standard sanitized error response guaranteeing zero leakage of credentials, passwords, or raw sensitive parameter values.

---

## 4. End-to-End Traceability Architecture

### `DataAccessExecutionContext`
Provides static thread-local management for distributed tracing:
```java
// Upstream web filter or Kafka consumer sets correlation ID
DataAccessExecutionContext.setCorrelationId("trace-abc-12345");

// Any subsequent library executor automatically inherits "trace-abc-12345"
QueryResponse<Order> response = queryExecutor.queryForResponse(request);
assertEquals("trace-abc-12345", response.getExecutionMetadata().getCorrelationId());

// Clean up thread-local at end of request
DataAccessExecutionContext.clear();
```
