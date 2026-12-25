# Configuration Reference Guide

The `data-access` library is configured via standard Spring Boot externalized configuration (e.g. `application.yml` or `application.properties`) under the `data-access` namespace.

---

## 1. Complete Property Reference Table

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `data-access.logging.enabled` | `boolean` | `true` | Enables execution lifecycle event logging. |
| `data-access.logging.log-sql` | `boolean` | `false` | When true, logs executed SQL statements (parameters are never logged directly). |
| `data-access.logging.slow-query-threshold` | `Duration` | `PT1S` (1s) | Queries taking longer than this duration are logged at WARN level. |
| `data-access.dialect.database-type` | `String` | `""` | Database dialect override: `postgres`, `mysql`, `oracle`. If blank, autodetected from DataSource. |
| `data-access.pagination.default-page-size`| `int` | `20` | Default page size if not specified in PageRequest. |
| `data-access.pagination.max-page-size` | `int` | `100` | Maximum allowable page size. Requests requesting more are rejected. |
| `data-access.retry.enabled` | `boolean` | `true` | Master switch for the automatic retry mechanism. |
| `data-access.retry.max-attempts` | `int` | `3` | Maximum total execution attempts (1 initial + (max-1) retries). |
| `data-access.retry.backoff-type` | `String` | `exponential` | Backoff calculation algorithm: `fixed` or `exponential`. |
| `data-access.retry.initial-delay` | `Duration` | `PT0.1S` (100ms) | Initial wait duration before the first retry attempt. |
| `data-access.retry.multiplier` | `double` | `2.0` | Multiplier applied per retry attempt under exponential backoff. |
| `data-access.retry.max-delay` | `Duration` | `PT2S` (2s) | Maximum wait duration ceiling under exponential backoff. |
| `data-access.cache.enabled` | `boolean` | `true` | Master switch for the caching abstraction layer. |
| `data-access.cache.default-ttl` | `Duration` | `PT5M` (5m) | Default time-to-live for cached query entries. |
| `data-access.cache.max-size` | `long` | `1000` | Maximum entry capacity for built-in `LocalCacheProvider`. |
| `data-access.cache.fail-mode` | `FailMode` | `FAIL_OPEN` | Resilience policy when cache provider throws: `FAIL_OPEN` or `FAIL_CLOSED`. |

---

## 2. Example `application.yml`

```yaml
data-access:
  logging:
    enabled: true
    log-sql: false # Set to true in local/development profiles only
    slow-query-threshold: 500ms
  dialect:
    database-type: postgres
  pagination:
    default-page-size: 25
    max-page-size: 200
  retry:
    enabled: true
    max-attempts: 4
    backoff-type: exponential
    initial-delay: 150ms
    multiplier: 2.0
    max-delay: 3s
  cache:
    enabled: true
    default-ttl: 10m
    max-size: 5000
    fail-mode: FAIL_OPEN
```

---

## 3. Production Environment Profiles

### Production Recommendation (`application-prod.yml`)
```yaml
data-access:
  logging:
    enabled: true
    log-sql: false # NEVER log SQL with literal queries in production
    slow-query-threshold: 1s
  pagination:
    max-page-size: 100 # Prevent memory exhaustion
  retry:
    enabled: true
    max-attempts: 3
    backoff-type: exponential
  cache:
    fail-mode: FAIL_OPEN # Keep app available even if Redis has issues
```
