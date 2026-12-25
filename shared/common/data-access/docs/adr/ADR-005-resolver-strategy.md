# ADR-005: Extensible Operation Resolver and Strategy Pattern

## Status
Accepted

## Context
A data access library must accommodate different database interaction modes: queries, updates, batch modifications, and potential custom extensions (such as stored procedures, bulk copy, vector similarity search, or streaming large result sets). Hardcoding conditional switch-case statements inside an execution engine violates the Open-Closed Principle (OCP) and makes it impossible for downstream services to introduce specialized execution handlers without modifying the library codebase.

## Decision
We implement the Strategy and Resolver design patterns:

1. `OperationType` represents the target operation category (`QUERY`, `UPDATE`, `BATCH`, `PROCEDURE`, `CUSTOM`).
2. `JdbcOperationHandler<REQ, RES>` defines a strongly-typed SPI contract:
   - `boolean supports(OperationType operationType)`
   - `RES handle(REQ request, ExecutionOptions options)`
3. Built-in handlers are provided for standard operations:
   - `QueryOperationHandler`
   - `UpdateOperationHandler`
   - `BatchOperationHandler`
4. `JdbcOperationResolver` discovers and aggregates all registered `JdbcOperationHandler` instances (via Spring dependency injection or explicit constructor wiring).
5. Consuming services can register custom handlers (e.g., `CustomBulkCopyHandler`) as Spring beans, which are automatically picked up by `JdbcOperationResolver`.

## Consequences
### Positive
- Strict adherence to SOLID principles: Open for extension, closed for modification.
- Clean separation of execution concerns: each handler is independently unit testable.
- Dynamic runtime dispatching based on request type with comprehensive error handling if no handler is registered.

### Negative
- Mild indirection overhead compared to direct executor method invocation.
- Requires generic type casting in the resolver, handled safely via type checking and verified contracts.
