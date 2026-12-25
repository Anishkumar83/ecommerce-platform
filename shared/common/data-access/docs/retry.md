# Automatic Retry & Write-Safety Guide

The `data-access` library features a write-safe retry engine built specifically for high-throughput e-commerce environments.

---

## 1. The Write-Safety Principle

In distributed architectures, automatic retries of database writes are inherently risky:
- If a client sends an `INSERT INTO payments` or `UPDATE inventory SET stock = stock - 1` and the database executes the operation successfully, but the network connection breaks before the ACK reaches the client, retrying the operation will execute it a *second time*.
- This leads to catastrophic errors: duplicate customer charges, negative inventory, or unique constraint violations.

### Invariant
1. **Reads are Retry-Safe:** Any read operation (`QueryRequest` or `options.isReadOnly() == true`) encountering a classified transient failure is automatically retried up to `maxAttempts`.
2. **Writes are NOT Retried by Default:** Any mutation operation encountering a transient failure is **aborted immediately** without retry, throwing `DataAccessUnsafeWriteRetryException`.
3. **Explicit Write Retry Override:** If and only if the developer asserts that a write operation is strictly idempotent, they can set:
   ```java
   ExecutionOptions options = ExecutionOptions.builder()
           .allowWriteRetry(true)
           .build();
   ```

---

## 2. Transient Error Classification

The `ExceptionClassifier` inspects standard SQLState codes and Spring JDBC exception hierarchies:

### Retryable SQLState Codes
- `08000`, `08003`, `08006`, `08007`, `08S01`: Connection lost, broken pipe, communication link failure.
- `40001`: PostgreSQL / SQL standard transaction serialization failure.
- `40P01`: PostgreSQL deadlock detected.
- `1205`, `1213`: MySQL lock wait timeout exceeded, deadlock victim.
- `57P01`, `57P02`, `57P03`: Database server shutdown/restart in progress.

### Non-Retryable Errors
- `23505`: Unique constraint violation (duplicate key).
- `23503`: Foreign key constraint violation.
- `22001`: String data right truncation.
- `42601`, `42000`: SQL syntax errors.
- Authentication or permission failures.

---

## 3. Backoff Algorithms

### Fixed Backoff (`BackoffStrategy.fixed(Duration)`)
Applies a constant delay between retry attempts (e.g. 100ms, 100ms, 100ms).

### Exponential Backoff (`BackoffStrategy.exponential(initial, multiplier, max)`)
Computes exponential growth capped at `max`:
$$\text{delay} = \min(\text{initial} \times \text{multiplier}^{\text{attempt}-1}, \text{max})$$

With defaults `initial=100ms`, `multiplier=2.0`, `max=2000ms`:
- Attempt 1 failure: wait 100ms
- Attempt 2 failure: wait 200ms
- Attempt 3 failure: wait 400ms

---

## 4. Usage Example

```java
// Read query with automatic retries
List<ProductDto> products = retryExecutor.execute(
        () -> queryExecutor.query("SELECT * FROM products WHERE active = true", productRowMapper),
        ExecutionOptions.builder().readOnly(true).build(),
        "fetch-active-products"
);

// Idempotent upsert write with explicit retry authorization
UpdateResult result = retryExecutor.execute(
        () -> updateExecutor.update(
                "INSERT INTO user_preferences (user_id, dark_mode) VALUES (?, ?) " +
                "ON CONFLICT (user_id) DO UPDATE SET dark_mode = EXCLUDED.dark_mode",
                userId, true
        ),
        ExecutionOptions.builder().allowWriteRetry(true).build(),
        "upsert-user-preferences"
);
```
