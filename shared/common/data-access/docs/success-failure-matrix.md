# Operations Success & Failure Outcome Matrix

This matrix details the exact behavioral outcome, returned value, or thrown exception for every operation under both nominal conditions and failure modes.

---

## 1. Query Execution (`JdbcQueryExecutor`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `query(request, mapper)` | Valid SQL, parameters match placeholders | Returns `List<T>` of mapped rows | None |
| `queryForObject(...)` | Query returns exactly 1 row | Returns `Optional.of(entity)` | None |
| `queryForObject(...)` | Query returns 0 rows, `ExpectedRows.ZERO_OR_ONE` | Returns `Optional.empty()` | None |
| `queryForObject(...)` | Query returns 0 rows, `ExpectedRows.EXACTLY_ONE` | Fails immediately | `DataAccessRowCountMismatchException` |
| `queryForObject(...)` | Query returns > 1 row, `ExpectedRows.EXACTLY_ONE` | Fails immediately | `DataAccessRowCountMismatchException` |
| `query(...)` | Database connection lost | Classified as transient error | `DataAccessConnectionException` |
| `query(...)` | Query execution exceeds timeout | Classified as transient error | `DataAccessTimeoutException` |
| `query(...)` | Invalid SQL syntax | Classified as non-transient error | `PlatformDataAccessException` |

---

## 2. Update Execution (`JdbcUpdateExecutor`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `update(request)` | Valid SQL, no row count constraint | Returns `UpdateResult(rowsAffected)` | None |
| `update(request)` | `expectedRowsAffected == 1`, exactly 1 row updated | Returns `UpdateResult(1)` | None |
| `update(request)` | `expectedRowsAffected == 1`, 0 rows updated | Mutation does not match expectation | `DataAccessRowCountMismatchException` |
| `updateWithGeneratedKey(...)` | Valid INSERT statement, key column exists | Returns `UpdateResult` with key in `getGeneratedKey()` | None |
| `update(...)` | Violates unique key constraint (e.g. duplicate email) | Classified as constraint violation | `DataAccessConstraintException` |
| `update(...)` | Violates foreign key constraint | Classified as constraint violation | `DataAccessConstraintException` |

---

## 3. Batch Execution (`JdbcBatchExecutor`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `batchUpdate(request)` | Multiple parameter rows, chunkSize = 500 | Batches executed in chunks, returns `BatchResult(totalModified)` | None |
| `batchUpdate(request)` | Empty parameter list | Returns `BatchResult.empty()` immediately | None |
| `batchUpdate(...)` | One item in batch violates constraint | Entire chunk aborts, rolling back uncommitted items | `DataAccessConstraintException` |

---

## 4. Generic CRUD (`CrudExecutor`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `create(metadata, entity)` | Valid entity and table | Inserts entity, returns generated primary key | None |
| `findById(metadata, id)` | Record exists | Returns `Optional.of(entity)` | None |
| `findById(metadata, id)` | Record does not exist | Returns `Optional.empty()` | None |
| `update(metadata, entity, id)` | Optimistic locking enabled, version matches | Updates columns, increments version, returns 1 | None |
| `update(metadata, entity, id)` | Optimistic locking enabled, version mismatch | Concurrent modification detected | `DataAccessConstraintException` |
| `deleteById(metadata, id)` | Record exists | Deletes row, returns 1 | None |

---

## 5. Pagination (`PaginationExecutor`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `paginate(...)` | Valid query, matching records exist | Returns `PageResult` with content slice and total count | None |
| `paginate(...)` | Total count is 0 | Empty table optimization: returns `PageResult.empty()` without data query | None |
| `paginate(...)` | `pageSize > maxPageSize` | Page size exceeds security limit | `DataAccessValidationException` |
| `paginate(...)` | `sort.getProperty()` contains SQL injection | Malicious identifier detected | `DataAccessValidationException` |

---

## 6. Dynamic Filter Engine (`FilterEngine`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `compile(group, whitelist)` | All fields in whitelist, valid criteria | Returns parameterized `FilterResult(whereSql, params)` | None |
| `compile(group, whitelist)` | Criteria contains field NOT in whitelist | Security violation | `DataAccessValidationException` |
| `compile(...)` with `IN` operator | Value is empty list `List.of()` | Generates safe `(1 = 0)` predicate | None |
| `compile(...)` with `EQ` operator | Value is `null` | Generates safe `column IS NULL` predicate | None |

---

## 7. Caching Coordinator (`CacheCoordinator`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `getOrLoad(...)` | Cache hit | Returns cached entity immediately without DB call | None |
| `getOrLoad(...)` | Cache miss | Calls DB supplier, stores in cache, returns entity | None |
| `getOrLoad(...)` | `bypassCache == true` | Skips cache lookup, calls DB supplier, returns entity | None |
| `getOrLoad(...)` | Cache provider throws, `FailMode.FAIL_OPEN` | Logs warning, falls back to DB supplier, returns entity | None |
| `getOrLoad(...)` | Cache provider throws, `FailMode.FAIL_CLOSED` | Cache outage protection | `DataAccessCacheException` |
| `invalidateOnMutation(...)` | Mutation succeeds | Runs mutation, evicts cache key | None |

---

## 8. Automatic Retries (`RetryExecutor`)

| Operation / Input Scenario | Precondition / State | Expected Result / Outcome | Exception Thrown (if failure) |
| :--- | :--- | :--- | :--- |
| `execute(...)` | Operation succeeds on attempt 1 | Returns result immediately without retry | None |
| `execute(...)` | Transient error on read query, succeeds attempt 2 | Retries after backoff delay, returns result | None |
| `execute(...)` | Transient error on read query, all attempts fail | Attempts exhausted | `DataAccessRetryExhaustedException` |
| `execute(...)` | Non-transient error (e.g. constraint violation) | Aborts immediately on first attempt | Original Exception re-thrown |
| `execute(...)` | Transient error on mutation, `allowWriteRetry == false`| Write safety guard: aborts without retry | `DataAccessUnsafeWriteRetryException` |
| `execute(...)` | Transient error on mutation, `allowWriteRetry == true` | Authorized write: retries after backoff delay | None (or exhausted) |
