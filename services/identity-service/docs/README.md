# Identity Service Documentation

Welcome to the technical documentation for the `identity-service` of the e-commerce platform.

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| **[Architecture Guide](architecture.md)** | Core system architecture, boundary contracts, component and sequence diagrams, and strict tenets (No JPA, No Constructor Injection, 100% POST-Only). |
| **[Configuration Guide](configuration.md)** | Externalized properties reference, environment variables, Spring profiles (`dev`, `prod`, `test`), and declarative Spring XML bean wiring (`context.xml`). |
| **[Error Handling Guide](error-handling.md)** | Standard API response envelope (`ApiResponse<T>`), centralized exception handler (`GlobalExceptionHandler`), and complete HTTP status code mapping matrix. |
| **[Retry & Resilience Guide](retry.md)** | Integration with `common:data-access` retry mechanism, transient vs non-transient exception classification, and write-safe exponential backoff. |
| **[Transaction Management Guide](transactions.md)** | Service transaction ownership (`@Transactional`), propagation policies (`REQUIRED` vs `REQUIRES_NEW` for audit logging), and optimistic concurrency control. |
| **[Connection Pooling Guide](connection-pooling.md)** | HikariCP pool sizing, PostgreSQL schema isolation (`identity`), connection leak detection, and Actuator metrics. |
| **[Observability & Audit Guide](observability.md)** | Distributed tracing with `CorrelationIdFilter`, SLF4J MDC, `DataAccessExecutionContext` propagation, structured logging, and immutable security audit trails. |
| **[Extension Points Guide](extension-points.md)** | Extending identity capabilities: IAM vs Party service boundary, custom claims enrichment, OAuth2/OIDC, MFA, and event streaming. |
| **[Testing & QA Guide](testing.md)** | Testing strategy, pyramid, 59-test automated catalog, MockMvc standalone slice testing, and execution instructions. |
| **[Security & IAM Guide](security.md)** | Defense-in-depth security model, BCrypt hashing, brute-force account lockout (5 attempts), refresh token rotation, and reuse attack mitigation. |
| **[Postman Collection Guide](../postman/README.md)** | Production Postman collection (23 POST endpoints), environment variable configuration, and automated token chaining. |
| **[Obsidian Knowledge Vault](../obsidian-vault/README.md)** | Full interconnected Obsidian vault with graph view, bidirectional links, and component maps. |
| **[Implementation Status Report](implementation-status.md)** | Executive production-readiness summary, 23 POST-only API checklist, Flyway migration status, and verification report. |
