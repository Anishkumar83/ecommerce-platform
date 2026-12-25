# ADR-008: Dynamic Filter Engine and Mandatory Whitelisting

## Status
Accepted

## Context
E-commerce search, catalog browsing, and administrative consoles require dynamic multi-field filtering (filtering products by price range, brand, availability, categories, rating, etc.). Naively constructing dynamic SQL via string concatenation exposes applications to catastrophic SQL injection attacks. Conversely, requiring engineers to write separate static SQL queries for every permutation of filters results in combinatorial explosion and unmaintainable code.

## Decision
We implement an AST-based, SQL-injection safe `FilterEngine`:

1. **Structured AST Specification:**
   - `FilterCriteria`: represents a single field predicate (field, `FilterOperator`, value).
   - Supports 12 relational operators: `EQ`, `NE`, `GT`, `GTE`, `LT`, `LTE`, `LIKE`, `IN`, `NOT_IN`, `IS_NULL`, `IS_NOT_NULL`, `BETWEEN`.
   - `FilterGroup`: composite group of criteria evaluated with `LogicalOperator.ALL` (AND) or `LogicalOperator.ANY` (OR), supporting arbitrary recursive nesting.
2. **Mandatory Field Whitelisting:**
   - Dynamic compilation requires a non-empty `FieldWhitelist`.
   - Any query attempting to filter on a field not present in the whitelist is immediately rejected with `DataAccessValidationException`.
3. **Parameterized SQL Generation:**
   - Field names are sanitized and verified against the whitelist.
   - All literal values are extracted into an indexed positional parameter list (`List<Object>`).
   - Literal values are NEVER concatenated into the SQL clause.
   - Graceful edge-case handling: `IN` operator with empty collection compiles safely to `(1 = 0)` rather than generating broken SQL syntax.

## Consequences
### Positive
- Absolute immunity to SQL injection across dynamic search and filtering interfaces.
- Consuming services define clean, declarative whitelists mapping directly to table columns.
- Seamless composability with pagination and queries.

### Negative
- Developers must explicitly declare whitelisted fields for every filterable endpoint or query.
