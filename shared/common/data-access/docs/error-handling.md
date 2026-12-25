# Error Handling & Exception Hierarchy Guide

The `data-access` library translates low-level JDBC driver exceptions and Spring `DataAccessException` instances into a clean, strongly-typed, sanitized hierarchy rooted at `DataAccessException` and `PlatformDataAccessException`.

---

## 1. Exception Hierarchy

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

## 2. Exception Classification Details

The `ExceptionClassifier` categorizes SQL errors by evaluating Spring exception types and SQLState codes:

| Exception Class | Trigger Conditions | Retryable? |
| :--- | :--- | :--- |
| `DataAccessConnectionException` | SQLState `08xxx`, `CannotGetJdbcConnectionException` | **Yes** (Reads / Allowed Writes) |
| `DataAccessTimeoutException` | SQLState `57014`, `QueryTimeoutException` | **Yes** (Reads / Allowed Writes) |
| `CannotAcquireLockException` (Deadlock) | SQLState `40001`, `40P01`, lock conflicts | **Yes** (Reads / Allowed Writes) |
| `DataAccessConstraintException` | SQLState `23505` (unique), `23503` (FK), `DataIntegrityViolationException` | **No** |
| `InvalidQueryException` | Syntax errors, bad parameters | **No** |
| `InvalidFilterException` | Field not in whitelist, unknown operator | **No** |
| `InvalidPaginationException` | Page size exceeds configured maximum | **No** |
| `UnsupportedDialectException` | Unsupported database product | **No** |
| `RetryExhaustedException` | Retries exceeded `maxAttempts` | **No** |
| `DataAccessUnsafeWriteRetryException` | Transient failure on write when `allowWriteRetry == false` | **No** |
| `CacheException` / `DataAccessCacheException` | Cache provider throws under `FAIL_CLOSED` | **No** |
| `DataAccessConfigurationException` | Unsupported operation type, missing beans | **No** |

---

## 3. Sensitive Data Sanitization in Exceptions

Database connection URLs and SQL queries frequently contain sensitive information (passwords, tokens, AWS keys).
`PlatformDataAccessException` automatically sanitizes error messages and SQL snippets:
- Tokens matching `password=***`, `secret=***`, `api_key=***`, or `Bearer ***` are masked with `[PROTECTED]` before inclusion in exception messages.
- Ensures exception logs and APM telemetry (Datadog, Dynatrace, Sentry) never leak database credentials.

---

## 4. `DataAccessErrorResponse` DTO

Consuming REST controllers or messaging dead-letter handlers can convert exceptions into safe, standardized `DataAccessErrorResponse` DTOs:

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
