# Dynamic Filter Engine Guide

The `FilterEngine` compiles dynamic search and filtering criteria into parameterized, injection-safe SQL `WHERE` clauses without exposing databases to SQL injection.

---

## 1. Supported Relational Operators

The engine supports 12 relational and logical operators via `FilterOperator`:

| Operator | SQL Equivalent | Example Usage | Generated Clause & Binding |
| :--- | :--- | :--- | :--- |
| `EQ` | `=` | `FilterCriteria.of("status", EQ, "ACTIVE")` | `status = ?` (`"ACTIVE"`) |
| `NE` | `<>` | `FilterCriteria.of("status", NE, "DELETED")` | `status <> ?` (`"DELETED"`) |
| `GT` | `>` | `FilterCriteria.of("price", GT, 100.0)` | `price > ?` (`100.0`) |
| `GTE` | `>=` | `FilterCriteria.of("rating", GTE, 4.5)` | `rating >= ?` (`4.5`) |
| `LT` | `<` | `FilterCriteria.of("stock", LT, 10)` | `stock < ?` (`10`) |
| `LTE` | `<=` | `FilterCriteria.of("price", LTE, 500.0)` | `price <= ?` (`500.0`) |
| `LIKE` | `LIKE` | `FilterCriteria.of("name", LIKE, "%phone%")` | `name LIKE ?` (`"%phone%"`) |
| `IN` | `IN (...)` | `FilterCriteria.of("category", IN, List.of("A", "B"))` | `category IN (?, ?)` (`"A"`, `"B"`) |
| `NOT_IN` | `NOT IN (...)` | `FilterCriteria.of("id", NOT_IN, List.of(1, 2))` | `id NOT IN (?, ?)` (`1`, `2`) |
| `IS_NULL` | `IS NULL` | `FilterCriteria.of("deleted_at", IS_NULL, null)` | `deleted_at IS NULL` (no params) |
| `IS_NOT_NULL`| `IS NOT NULL`| `FilterCriteria.of("verified_at", IS_NOT_NULL, null)` | `verified_at IS NOT NULL` (no params) |
| `BETWEEN` | `BETWEEN ? AND ?`| `FilterCriteria.of("price", BETWEEN, List.of(10, 50))`| `price BETWEEN ? AND ?` (`10`, `50`) |

---

## 2. Mandatory Field Whitelisting

To guarantee that arbitrary query parameters cannot target hidden or sensitive columns (e.g. `password_hash`, `ssn`), the filter engine **strictly requires** a `FieldWhitelist`:

```java
FieldWhitelist whitelist = FieldWhitelist.of("status", "price", "category", "rating", "created_at");
```
Attempting to compile a criteria whose field is not in the whitelist immediately throws `DataAccessValidationException("Field is not whitelisted: ...")`.

---

## 3. Nested Boolean Logic: `ALL` (AND) and `ANY` (OR)

Criteria can be grouped using `FilterGroup` and combined with boolean logic, supporting arbitrary recursive nesting:

```java
// Logic: status = 'ACTIVE' AND (category = 'ELECTRONICS' OR category = 'COMPUTERS')
FilterGroup categoryGroup = FilterGroup.any(
        FilterCriteria.of("category", FilterOperator.EQ, "ELECTRONICS"),
        FilterCriteria.of("category", FilterOperator.EQ, "COMPUTERS")
);

FilterGroup rootGroup = FilterGroup.all(
        FilterCriteria.of("status", FilterOperator.EQ, "ACTIVE"),
        categoryGroup
);

FilterResult result = filterEngine.compile(rootGroup, whitelist);

// Generated SQL: (status = ? AND (category = ? OR category = ?))
// Positional Params: ["ACTIVE", "ELECTRONICS", "COMPUTERS"]
```

---

## 4. Edge-Case Safety: Empty IN List Handling

In SQL, executing `column IN ()` results in a fatal syntax error. When `FilterOperator.IN` or `NOT_IN` is passed an empty collection:
- `IN` with empty list compiles safely to `(1 = 0)` (evaluates to FALSE without error).
- `NOT_IN` with empty list compiles safely to `(1 = 1)` (evaluates to TRUE without error).
