# Security & Defense-in-Depth Guide

Security is a primary design tenet of the `data-access` capability library. The library implements multi-layered defenses against SQL injection, denial-of-service, and sensitive data leakage.

---

## 1. Multi-Layer SQL Injection Defenses

### Layer 1: Universal Parameter Binding
All values provided to `JdbcQueryExecutor`, `JdbcUpdateExecutor`, and `JdbcBatchExecutor` are bound via `PreparedStatement` positional parameters (`?`) or named parameters (`:param`). Values are never concatenated into SQL strings.

### Layer 2: SQL Identifier Sanitization (`SqlSanitizer`)
Dynamic queries often require dynamic column or table names (e.g. dynamic sorting or table metadata). SQL parameters cannot be used for column or table names.
`SqlSanitizer.validateIdentifier(identifier)` enforces strict identifier validation:
- Permitted characters: `^[a-zA-Z_][a-zA-Z0-9_]*$`
- Any presence of semicolons (`;`), dashes (`--`), quotes (`'`, `"`), brackets, whitespace, or SQL keywords immediately throws `DataAccessValidationException`.

### Layer 3: Mandatory Field Whitelisting for Filters
The `FilterEngine` requires an explicit, immutable `FieldWhitelist`. Even if an identifier is syntactically valid (e.g. `is_admin`, `password_hash`), if it is not present in the caller's whitelist, compilation fails immediately.

---

## 2. Denial-of-Service (DoS) Protection

1. **Maximum Page Size Cap:** Enforced by `PaginationExecutor` (`data-access.pagination.max-page-size`, default 100). Prevents clients from requesting unbounded result sets that trigger JVM OutOfMemoryError.
2. **Query Timeouts:** Configurable globally and per-query via `ExecutionOptions.builder().timeout(Duration)`. Cancels runaway queries on the database server before they tie up connection pool threads.

---

## 3. Sensitive Data Masking & Credential Protection

Database logs, exception traces, and telemetry must never expose sensitive customer data or credentials.

### Credential Masking in Exceptions
`PlatformDataAccessException` masks connection URLs and error strings matching patterns such as:
- `password=[PROTECTED]`
- `secret=[PROTECTED]`
- `token=[PROTECTED]`
- `Bearer [PROTECTED]`

### SQL Parameter Logging Separation
`LoggingDataAccessListener` logs SQL query templates (when enabled via `data-access.logging.log-sql: true`), but **never logs bound parameter values**. This ensures credit card numbers, personal identifiers (PII), or authorization tokens bound as parameters are never written to application disk logs.
