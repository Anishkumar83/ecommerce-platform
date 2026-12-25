# ADR-006: Write-Safe Automatic Retries and Backoff Policies

## Status
Accepted

## Context
Transient database failures (network blips, momentary connection dropouts, deadlock victim selection, lock timeout waits) occur routinely in high-volume e-commerce environments. While retrying read operations is generally safe, automatically retrying non-idempotent write operations (such as credit card payment ledger inserts, stock deductions, or order creation) can lead to double billing, corrupted inventory counts, or violated unique constraints if the original write succeeded on the database server right before network acknowledgment dropped.

## Decision
We establish a strict, write-safe automatic retry engine:

1. **Transient Classification:**
   - Errors are classified by `ExceptionClassifier` examining SQLState codes (e.g., PostgreSQL `40001` serialization failure, `40P01` deadlock detected, `08006` connection failure) and Spring transient exceptions (`TransientDataAccessException`, `CannotAcquireLockException`).
2. **Write Safety Invariant:**
   - Read operations (`isReadOnly() == true`) with transient errors are retried automatically up to `maxAttempts`.
   - Mutation operations (`isReadOnly() == false`) are NEVER retried by default.
   - Mutation operations can only be retried if the caller explicitly configures `ExecutionOptions.builder().allowWriteRetry(true).build()`, asserting that the write is strictly idempotent (e.g., an idempotent upsert or conditional update with versioning).
3. **Pluggable Backoff Strategies:**
   - Fixed backoff: `BackoffStrategy.fixed(Duration)`.
   - Exponential backoff with jitter ceiling: `BackoffStrategy.exponential(Duration initial, double multiplier, Duration max)`.
4. When attempts are exhausted, the engine wraps the underlying cause in `DataAccessRetryExhaustedException` preserving attempt counts and total elapsed duration.

## Consequences
### Positive
- Guarantees zero accidental duplicate side-effects on the database during network partitions.
- Absorbs microsecond deadlocks and transient reconnections automatically for queries.
- Gives developers granular per-query control over write retries when idempotency is guaranteed.

### Negative
- Non-idempotent writes failing due to transient deadlocks will fail back to the caller/service, which must handle compensation or saga retry at the workflow level.
