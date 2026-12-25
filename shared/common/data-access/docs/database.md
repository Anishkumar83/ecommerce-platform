# Database Dialects, Parameter Binding & Key Generation

The `data-access` library isolates all database vendor differences behind structured abstractions while preserving full relational database capabilities.

---

## 1. Supported Relational Databases

| Database | Supported Version | Dialect Class | Pagination Syntax | Identifier Quoting |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL** | 14, 15, 16, 17 | `PostgresDialect` | `LIMIT ? OFFSET ?` | `"column_name"` |
| **MySQL / MariaDB** | 8.0+, 10.5+ | `MySqlDialect` | `LIMIT ?, ?` | `` `column_name` `` |
| **Oracle Database** | 19c, 21c, 23ai | `OracleDialect` | `OFFSET ? ROWS FETCH NEXT ? ROWS ONLY` | `"COLUMN_NAME"` |
| **H2 Database** (Testing) | 2.x | Treated as `PostgresDialect` | `LIMIT ? OFFSET ?` | `"COLUMN_NAME"` |

---

## 2. Dialect Resolution Mechanism

The `DialectResolver` determines the active `DatabaseDialect` through a 3-tier precedence check:
1. **Explicit Property Override:** If `data-access.dialect.database-type` is set in configuration, the resolver directly returns the requested dialect.
2. **DataSource Metadata Inspection:** If the property is empty and a `DataSource` bean is present in the Spring application context, the resolver calls `connection.getMetaData().getDatabaseProductName()` to auto-detect PostgreSQL, MySQL, or Oracle.
3. **Fallback:** Defaults safely to `PostgresDialect`.

Consuming services can also register custom dialects at runtime:
```java
dialectResolver.registerDialect("cockroachdb", new PostgresDialect());
```

---

## 3. Parameter Binding: Positional vs. Named

Both positional and named parameters are supported across all query, update, and batch executors.

### Positional Parameters (`?`)
Parameters are indexed in the order they appear in the query:
```java
List<OrderDto> orders = queryExecutor.query(
        "SELECT id, total_amount FROM orders WHERE customer_id = ? AND status = ?",
        List.of("CUST-100", "COMPLETED"),
        orderRowMapper
);
```

### Named Parameters (`:paramName`)
Useful for queries with many parameters or dynamic filters:
```java
Map<String, Object> params = Map.of(
        "customerId", "CUST-100",
        "status", "COMPLETED",
        "minAmount", 50.00
);

List<OrderDto> orders = queryExecutor.query(
        "SELECT id, total_amount FROM orders WHERE customer_id = :customerId AND status = :status AND total_amount >= :minAmount",
        params,
        orderRowMapper
);
```

---

## 4. Primary Key Generation Support

When inserting records with auto-increment, `SERIAL`, `BIGSERIAL`, or `IDENTITY` columns, `JdbcUpdateExecutor` extracts the database-generated key cleanly without requiring separate `SELECT lastval()` queries:

```java
UpdateRequest request = UpdateRequest.builder()
        .sql("INSERT INTO orders (customer_id, total_amount) VALUES (?, ?)")
        .positionalParams(List.of("CUST-999", 149.99))
        .build();

UpdateResult result = updateExecutor.updateWithGeneratedKey(request, "id");

Long generatedId = (Long) result.getGeneratedKey().orElseThrow();
```
Under the hood, `JdbcUpdateExecutorImpl` uses Spring's `GeneratedKeyHolder` and configures `Statement.RETURN_GENERATED_KEYS`.
