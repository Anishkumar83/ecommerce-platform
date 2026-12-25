# ADR-010: Prohibition of Domain Repositories and Entities in the Shared Library

## Status
Accepted

## Context
A recurring anti-pattern in shared platform development is embedding domain concepts (`Product`, `Order`, `Customer`, `ProductRepository`, `OrderRepository`) inside shared infrastructure libraries. This practice leads to severe organizational and technical dysfunction:
- Domain models become bloated compromises attempting to satisfy divergent microservice requirements.
- Any change to an entity schema in one service forces recompilation, testing, and deployment across all other services.
- Violates Bounded Context principles from Domain-Driven Design (DDD): an Order service's view of a product (id, price, tax code) is vastly different from a Warehouse service's view (dimensions, weight, bin location).

## Decision
We strictly prohibit any domain entities, business repositories, or business SQL queries in the `data-access` library:

1. **Library Provides Capabilities, Not Business Logic:**
   - The library provides execution engines (`JdbcQueryExecutor`, `JdbcUpdateExecutor`, `JdbcBatchExecutor`, `CrudExecutor`), filtering, pagination, retries, and caching.
   - The library has zero knowledge of `Product`, `Order`, `Inventory`, or e-commerce business domains.
2. **Domain Repositories Reside Exclusively in Consuming Services:**
   - Consuming services create their own domain repositories (e.g., `OrderRepositoryImpl`, `CatalogRepository`) and inject the library's `JdbcQueryExecutor` or `CrudExecutor`.
   - Domain SQL statements, column mappings, and transaction annotations are authored and owned inside the service boundary.

## Consequences
### Positive
- Strict domain isolation and loose coupling across the entire platform.
- Individual services evolve their schemas, queries, and domain models independently with zero cross-service lockstep releases.
- The `data-access` library maintains a pristine, stable surface area that rarely requires breaking changes.

### Negative
- Consuming service developers cannot rely on a pre-packaged "all-in-one" entity repository; they must author repositories within their service using library primitives.
