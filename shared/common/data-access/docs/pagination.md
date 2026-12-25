# Dialect-Aware Pagination Guide

The `data-access` library provides high-performance, injection-safe, dialect-aware database pagination through `PaginationExecutor`.

---

## 1. Core Model Records

### `PageRequest`
- `page`: 0-indexed page number (must be $\ge 0$).
- `size`: number of records per page (must be $> 0$ and $\le \text{maxPageSize}$).
- `sort`: optional `SortOrder` specifying property name and direction (`ASC`, `DESC`).

### `PageResult<T>`
- `content`: `List<T>` elements for the requested page slice.
- `page`: current page index.
- `size`: requested page size.
- `totalElements`: total count of matching rows across the entire database table.
- `totalPages`: computed total pages: $\lceil \text{totalElements} / \text{size} \rceil$.
- `hasNext()`: `true` if `page < totalPages - 1`.
- `hasPrevious()`: `true` if `page > 0`.

---

## 2. Dialect Independence

Pagination queries automatically adapt to the database dialect resolved for the application:
- **PostgreSQL / H2:** Appends `LIMIT :pageSize OFFSET :offset`.
- **MySQL / MariaDB:** Appends `LIMIT :offset, :pageSize`.
- **Oracle:** Appends `OFFSET :offset ROWS FETCH NEXT :pageSize ROWS ONLY`.

---

## 3. Security & Safety Guardrails

### 3.1 SQL Injection Prevention in Sorting
Clients frequently pass sort fields directly from HTTP query parameters (e.g. `?sort=price,desc`). If injected blindly into `ORDER BY`, attackers can exploit SQL injection.
`PaginationExecutorImpl` sanitizes all sort property names using `SqlSanitizer.validateIdentifier(sort.getProperty())`. Any malicious identifier (containing semicolons, quotes, whitespace, comments, or operators) throws `DataAccessValidationException`.

### 3.2 Maximum Page Size Enforcement
To prevent attackers or runaway clients from requesting millions of records and exhausting JVM heap memory, `PaginationExecutorImpl` rejects requests where `pageRequest.getPageSize() > maxPageSize` (default: 100).

### 3.3 Empty Table Optimization
Before executing the data query, `PaginationExecutorImpl` calculates the total count via `dialect.count(baseSql)`. If the count is 0, it returns `PageResult.empty()` immediately without executing the slicing query, saving database I/O.

---

## 4. Usage Example

```java
PageRequest pageRequest = PageRequest.of(0, 20, SortOrder.desc("created_at"));

PageResult<OrderDto> result = paginationExecutor.paginate(
        "SELECT id, customer_id, total_amount, created_at FROM orders WHERE status = ?",
        List.of("COMPLETED"),
        pageRequest,
        orderRowMapper
);

System.out.printf("Page %d of %d (Total Items: %d)%n",
        result.page(), result.totalPages(), result.totalElements());
for (OrderDto order : result.content()) {
    System.out.println(order.id());
}
```
