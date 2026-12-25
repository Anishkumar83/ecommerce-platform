# Observability, Metrics & Lifecycle Hooks Guide

The `data-access` library provides fine-grained observability hooks across the lifecycle of every database interaction, backed by structured logging, end-to-end distributed tracing, and sensitive parameter protection.

---

## 1. Lifecycle Hooks: `DataAccessListener`

The `DataAccessListener` interface defines callbacks executed during database operations:

```java
public interface DataAccessListener {
    default void beforeExecute(ExecutionContext context) {}
    default void afterExecute(ExecutionContext context, ExecutionResult result) {}
    default void onError(ExecutionContext context, Throwable throwable) {}
    default void onRetry(ExecutionContext context, int attempt, Throwable lastError) {}
}
```

### Context Metadata (`ExecutionContext` & `DataAccessExecutionContext`)
Every operation carries rich contextual data implementing `DataAccessExecutionContext`:
- `executionId`: Unique execution identifier generated per operation invocation.
- `correlationId`: Distributed tracing correlation identifier inherited from thread-local or explicit options.
- `operation`: Logical name of the operation (e.g. `QUERY`, `UPDATE`, `BATCH`).
- `operationType`: High-level operation category.
- `sql`: The executed SQL statement (sanitized).
- `startTimeNanos`: High-precision nanosecond start time.
- `durationMs`: Total elapsed duration computed via `System.nanoTime()`.
- `attributes`: Extensible attribute map.

### Distributed Tracing Correlation
```java
// Set correlation ID at edge (e.g., HTTP filter, message listener)
DataAccessExecutionContext.setCorrelationId(traceId);

// Clean up thread-local after request completion
DataAccessExecutionContext.clear();
```

---

## 2. Built-in Listeners

### 2.1 `CompositeDataAccessListener`
Aggregates multiple listeners and broadcasts events safely. If any listener throws an unexpected exception, it is caught and logged, guaranteeing that a faulty observability plugin never breaks database execution.

### 2.2 `LoggingDataAccessListener`
Emits structured, parameterized logs with SLF4J:
- **Operation Start:** Logged at `DEBUG` level with execution ID and correlation ID.
- **Normal Completion:** Logged at `INFO` level with duration in milliseconds and affected rows.
- **Slow Query Warning:** Operations exceeding 1000ms are automatically flagged with `WARN`:
- **Retry Logging:** Logged at `WARN` with attempt number and error message.
- **Operation Failure:** Logged at `ERROR` with sanitized message and duration.

#### Structured Production Log Output Example
```log
2026-09-26 10:15:30.123 [main] INFO  c.e.p.d.o.LoggingDataAccessListener - Data access operation completed. operation=QUERY, executionId=a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d, correlationId=corr-9876, durationMs=12, affectedRows=0
2026-09-26 10:15:30.456 [main] WARN  c.e.p.d.o.LoggingDataAccessListener - Retrying data access operation. operation=QUERY, executionId=a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d, correlationId=corr-9876, attempt=1, error=Connection reset
2026-09-26 10:15:31.789 [main] WARN  c.e.p.d.o.LoggingDataAccessListener - SLOW QUERY detected. operation=QUERY, executionId=b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e, correlationId=corr-5432, durationMs=2340, affectedRows=1000, resultSize=1000
```

---

## 3. Integrating with OpenTelemetry / Micrometer

Consuming services can easily implement custom `DataAccessListener` beans. The library automatically discovers and wires them into `CompositeDataAccessListener`:

```java
@Component
public class OpenTelemetryDataAccessListener implements DataAccessListener {

    private final Tracer tracer;

    public OpenTelemetryDataAccessListener(OpenTelemetry openTelemetry) {
        this.tracer = openTelemetry.getTracer("com.ecommerce.platform.data-access");
    }

    @Override
    public void beforeExecute(ExecutionContext context) {
        Span span = tracer.spanBuilder("db." + context.getOperation().toLowerCase())
                .setAttribute("db.execution_id", context.getExecutionId())
                .setAttribute("db.correlation_id", context.getCorrelationId() != null ? context.getCorrelationId() : "")
                .setAttribute("db.operation", context.getOperation())
                .startSpan();
        context.setAttribute("otel.span", span);
    }

    @Override
    public void afterExecute(ExecutionContext context, ExecutionResult result) {
        Span span = (Span) context.getAttributes().get("otel.span");
        if (span != null) {
            span.setAttribute("db.affected_rows", result.affectedRows());
            span.end();
        }
    }

    @Override
    public void onError(ExecutionContext context, Throwable throwable) {
        Span span = (Span) context.getAttributes().get("otel.span");
        if (span != null) {
            span.recordException(throwable);
            span.setStatus(StatusCode.ERROR);
            span.end();
        }
    }
}
```
