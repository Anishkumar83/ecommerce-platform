# ADR-003: Ownership of Connection Pooling and HikariCP Configuration

## Status
Accepted

## Context
Connection pooling parameters (maximum pool size, minimum idle connections, connection timeout, idle timeout, leak detection threshold, validation query) vary dramatically across services in an e-commerce platform. For instance:
- An Order Checkout service handling intense bursts of writes requires a tuned pool with tight timeouts and low latency.
- An Analytics/Reporting service requires a small pool with long query timeouts.
- A Read-Heavy Catalog service requires a larger pool distributed across read replicas.

Embedding HikariCP connection configuration inside a shared library would enforce rigid global defaults, prevent service-level performance tuning, and introduce security risks regarding credential distribution.

## Decision
The consuming service retains complete ownership of `DataSource` and `HikariCP` configuration.

1. The `data-access` library does NOT create or instantiate `DataSource` or `HikariDataSource` beans.
2. The library consumes `DataSource` only when necessary for dialect metadata autodetection via `ObjectProvider<DataSource>` in `DataAccessAutoConfiguration`.
3. All connection acquisition, release, validation, and pool exhaustion handling is managed by the consuming service's `DataSource` and Spring's `DataSourceUtils`.
4. The library documents recommended HikariCP production configuration baselines for consuming microservices.

## Consequences
### Positive
- Consuming services can configure single-node, read-replica routing, Aurora multi-master, or multi-tenant DataSources without library interference.
- Database credentials (vault tokens, AWS IAM database authentication, Kubernetes secrets) remain isolated within service boundaries.
- No risk of the library holding idle connections or leaking resources.

### Negative
- Consuming services must configure their own connection pool and monitoring (e.g., HikariCP Micrometer metrics).
