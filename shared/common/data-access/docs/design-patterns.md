# Design Patterns in Data Access Library

The `data-access` library deliberately employs classical and modern enterprise software design patterns to achieve loose coupling, extensibility, high cohesion, and strict safety.

---

## 1. Strategy Pattern

### Where Used
- **Database Dialects:** `DatabaseDialect` interface with implementations `PostgresDialect`, `MySqlDialect`, and `OracleDialect`.
- **Retry Backoff:** `BackoffStrategy` interface with `FixedBackoffStrategy` and `ExponentialBackoffStrategy`.

### Implementation Detail
Rather than scattering procedural vendor-specific SQL branches throughout executors, dialect behavior is encapsulated behind `DatabaseDialect`. At runtime, `PaginationExecutor` and `CrudExecutor` invoke polymorphic methods:
```java
String pagedSql = dialect.paginate(baseSql, pageRequest.getOffset(), pageRequest.getPageSize());
String quotedCol = dialect.quoteIdentifier(columnName);
```

Similarly, the retry mechanism calculates wait intervals polymorphically:
```java
Duration delay = backoffStrategy.calculateDelay(attemptNumber);
```

---

## 2. Resolver / Chain-of-Responsibility Pattern

### Where Used
- **Operation Dispatcher:** `JdbcOperationResolver` and `JdbcOperationHandler<REQ, RES>`.
- **Dialect Resolver:** `DialectResolver`.

### Implementation Detail
`JdbcOperationResolver` holds a collection of `JdbcOperationHandler<?, ?>` implementations. When `dispatch(type, request, options)` is called, the resolver queries each handler's `supports(operationType)` predicate:
```java
public <REQ, RES> RES dispatch(OperationType type, REQ request, ExecutionOptions options) {
    JdbcOperationHandler<REQ, RES> handler = (JdbcOperationHandler<REQ, RES>) handlers.stream()
            .filter(h -> h.supports(type))
            .findFirst()
            .orElseThrow(() -> new DataAccessConfigurationException("No handler found for: " + type));
    return handler.handle(request, options);
}
```
This enables consuming services to introduce new execution strategies (such as vector embeddings or stored procedures) without modifying library code.

---

## 3. Adapter / Facade Pattern

### Where Used
- **JDBC Executors:** `JdbcQueryExecutorImpl`, `JdbcUpdateExecutorImpl`, `JdbcBatchExecutorImpl`.

### Implementation Detail
Spring JDBC exposes hundreds of overloaded methods across `JdbcTemplate`, `NamedParameterJdbcTemplate`, `PreparedStatementCreator`, and `PreparedStatementSetter`. The executors act as a simplified, type-safe Facade/Adapter layer:
- Normalizes positional (`?`) vs. named (`:param`) parameters into uniform API requests (`QueryRequest`, `UpdateRequest`, `BatchRequest`).
- Adapts low-level raw JDBC `SQLException` and Spring `DataAccessException` into our clean, classified `PlatformDataAccessException` hierarchy.
- Enforces timeout and fetch-size options uniformly.

---

## 4. Builder Pattern

### Where Used
- **Immutable Domain Records & Value Objects:**
  - `ExecutionOptions.builder()`
  - `QueryRequest.builder()`
  - `UpdateRequest.builder()`
  - `BatchRequest.builder()`
  - `PageRequest.of(...)`
  - `RetryPolicy.builder()`
  - `CachePolicy.builder()`
  - `FilterCriteria.builder()` / fluent DSL

### Implementation Detail
All API requests and configuration policies are immutable Java records or final classes. The Builder pattern guarantees thread-safety, eliminates telescope constructor anti-patterns, and ensures default configurations are reliably applied:
```java
ExecutionOptions options = ExecutionOptions.builder()
        .timeout(Duration.ofSeconds(3))
        .fetchSize(500)
        .readOnly(true)
        .build();
```

---

## 5. Composite Pattern

### Where Used
- **Observability Listeners:** `CompositeDataAccessListener` implementing `DataAccessListener`.
- **Filter AST Nodes:** `FilterGroup` containing lists of `FilterCriteria` and nested `FilterGroup` nodes.

### Implementation Detail
`CompositeDataAccessListener` aggregates multiple `DataAccessListener` instances (such as `LoggingDataAccessListener`, metrics collectors, OpenTelemetry tracers). Clients interact with a single interface, while the composite fans out lifecycle events safely:
```java
public class CompositeDataAccessListener implements DataAccessListener {
    private final List<DataAccessListener> listeners;

    @Override
    public void onExecutionStart(ExecutionContext context) {
        for (DataAccessListener listener : listeners) {
            try {
                listener.onExecutionStart(context);
            } catch (Exception ex) {
                // Safeguard against faulty listener breaking DB execution
            }
        }
    }
}
```

---

## 6. Template Method Pattern

### Where Used
- **Transaction & Safe Execution Wrappers:**
`RetryExecutor.execute(Supplier<T>, ExecutionOptions, String)` and `CacheCoordinator.getOrLoad(String, CachePolicy, Supplier<T>)`.

### Implementation Detail
The lifecycle skeleton (checking cache, evaluating retry eligibility, sleeping for backoff, recording metrics, catching exceptions) is fixed in the coordinator. The domain-specific database operation is passed in as a functional `Supplier<T>`:
```java
public <T> T getOrLoad(String key, CachePolicy policy, Supplier<T> dbLoader) {
    // 1. Check cache
    // 2. Fall back to dbLoader.get()
    // 3. Populate cache
    // 4. Handle fail-open / fail-closed
}
```
