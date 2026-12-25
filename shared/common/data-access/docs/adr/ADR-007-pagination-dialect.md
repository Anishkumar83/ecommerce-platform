# ADR-007: Dialect-Aware Pagination and Guardrails

## Status
Accepted

## Context
E-commerce applications frequently paginate large datasets (product listings, customer orders, review queues). Different RDBMS vendors support vastly different SQL syntax for pagination:
- PostgreSQL & H2: `LIMIT ? OFFSET ?`
- MySQL & MariaDB: `LIMIT ?, ?` or `LIMIT ? OFFSET ?` with backtick column quoting
- Oracle: `OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`

Furthermore, pagination without safeguards presents significant risks:
- Attackers requesting `pageSize=1000000` can exhaust JVM heap memory (OOM).
- Deep offset pagination without index optimization causes severe database table scan overhead.
- SQL injection through user-controlled `sortBy` column strings.
- Executing expensive data queries when total matching count is zero.

## Decision
We introduce a decoupled, dialect-aware `PaginationExecutor`:

1. **DatabaseDialect Abstraction:**
   - Dialects (`PostgresDialect`, `MySqlDialect`, `OracleDialect`) generate vendor-specific pagination SQL and identifier quoting.
   - `DialectResolver` autodetects dialect from `DataSource` metadata or falls back to `data-access.dialect.database-type` configuration.
2. **Security & Validation Guardrails:**
   - Maximum page size enforcement: queries exceeding `data-access.pagination.max-page-size` (default 100) are automatically rejected with `DataAccessValidationException`.
   - Sort column sanitization: sorting column names are validated against strict alphanumeric/underscore identifiers using `SqlSanitizer` before injection into `ORDER BY`.
3. **Empty Table Optimization:**
   - Executes total count query first. If `totalElements == 0`, immediately returns `PageResult.empty()` without executing the data slicing query.

## Consequences
### Positive
- Cross-database SQL compatibility without application-level branching.
- Immunity to SQL injection via sorting parameters.
- Prevention of denial-of-service memory exhaustion via malicious page size requests.
- Substantial performance improvement for empty search/filter queries.

### Negative
- Slicing pagination via `OFFSET` still carries database performance degradation on extremely deep pages (e.g., page 50,000); for unbounded datasets, keyset/cursor pagination should be considered.
