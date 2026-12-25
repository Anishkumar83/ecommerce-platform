# Identity Service - Retry & Resilience Strategy

## Overview

In a distributed, high-throughput microservices architecture, network blips, database failovers, connection timeouts, and transaction deadlocks inevitably occur. The `identity-service` leverages the robust, write-safe retry engine built into `common:data-access` to transparently survive transient failures while maintaining strict transactional data consistency.

---

## 1. Retry Principles & Write-Safety Rules

1. **Idempotency Awareness**:
   - **Read Operations (`JdbcQueryExecutor`)**: Always classified as safe for automatic retries. If a connection is interrupted during a query, the query is transparently retried up to the configured limit.
   - **Write Operations (`JdbcUpdateExecutor`)**: By default, writes are **NOT** blindly retried unless the operation is verified to be safe or explicit retry flags (`allowWriteRetry: true`) are set. This prevents accidental duplicate mutations.
2. **Transient vs Non-Transient Classification**:
   The exception classifier inspects PostgreSQL SQLState codes and Spring error hierarchies before deciding whether to attempt a retry.

---

## 2. Classification Matrix

| SQLState / Error Condition | Classification | Action | Rationale |
| :--- | :---: | :---: | :--- |
| `08001`, `08003`, `08006` (Connection Loss) | **TRANSIENT** | **RETRY** | Database or network connection dropped; fresh connection will succeed. |
| `40001` (Serialization Failure) | **TRANSIENT** | **RETRY** | Concurrent transaction collision; retrying the transaction will succeed. |
| `40P01` (Deadlock Detected) | **TRANSIENT** | **RETRY** | PostgreSQL resolved deadlock by aborting one transaction; retry succeeds. |
| `57P01`, `57P02` (Admin Shutdown) | **TRANSIENT** | **RETRY** | Failover in progress to read/write replica. |
| `23505` (Unique Constraint Violation) | **NON-TRANSIENT** | **FAIL FAST** | Duplicate username/email/token. Retrying will never succeed. |
| `23503` (Foreign Key Violation) | **NON-TRANSIENT** | **FAIL FAST** | Referenced entity does not exist. Immediate application error. |
| `23514` (Check Constraint Violation) | **NON-TRANSIENT** | **FAIL FAST** | Status or active code violated enum constraints. |
| `42601` (Syntax Error) | **NON-TRANSIENT** | **FAIL FAST** | Malformed SQL statement. |

---

## 3. Backoff Algorithm & Configuration

The service uses an exponential backoff formula with jitter to prevent the "thundering herd" problem during database restarts or network recoveries.

$$\text{delay}_i = \min(\text{maxDelay}, \text{initialDelay} \times \text{multiplier}^{(i-1)})$$

### Default Parameters (`application.yml`):
```yaml
data-access:
  retry:
    max-attempts: 3
    initial-backoff-ms: 100
    multiplier: 2.0
    max-backoff-ms: 1000
```

- **Attempt 1**: Executes immediately.
- **Attempt 2** (First Retry): Waits ~100ms.
- **Attempt 3** (Second Retry): Waits ~200ms.
- **Exhaustion**: If all 3 attempts fail, a `DataAccessRetryExhaustedException` is thrown and mapped to a sanitized `500 DATABASE_ERROR` response.
