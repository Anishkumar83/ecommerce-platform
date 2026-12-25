---
title: Data-Access Library Integration
tags:
  - integration
  - data-access
  - spring-jdbc
layer: infrastructure
status: production-ready
---

# 🔌 `common:data-access` Integration

The `identity-service` integrates with the platform's reusable data-access engine:

```groovy
// build.gradle
implementation project(':common:data-access')
```

---

## 🏛️ Separation of Concerns

```mermaid
graph LR
    subgraph ConsumingService ["Consuming Service: identity-service"]
        DS["DataSource & HikariCP"]
        XML["context.xml (Wiring)"]
        SQL["Domain SQL Queries"]
        TX["@Transactional Boundaries"]
        Audit["Audit Log Tables"]
    end

    subgraph DataAccessLib ["Reusable Library: common:data-access"]
        QE["QueryExecutor"]
        ES["ExecutionStrategy"]
        Dialect["PostgreSqlDialect"]
        Retry["RetryEngine"]
        Page["PageRequest / PageResult"]
        Context["DataAccessExecutionContext"]
    end

    ConsumingService -->|Delegates execution| DataAccessLib
```

### What Identity Service Owns:
- DataSource and HikariCP connection configuration
- Database URL, credentials, and Flyway migrations
- Domain repositories and parameterized SQL strings
- Transaction boundaries (`@Transactional`)

### What `common:data-access` Owns:
- Generic query, update, and batch execution
- Execution strategy abstraction (`StandardExecutionStrategy`)
- SQL retry mechanism on transient failures (deadlocks `40P01`, serialization `40001`)
- Database dialect handling (`PostgreSqlDialect`)
- ThreadLocal correlation context (`DataAccessExecutionContext`)
