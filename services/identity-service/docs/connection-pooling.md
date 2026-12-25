# Identity Service - Connection Pooling Guide

## Overview

In alignment with platform architectural principles, **the consuming service owns the DataSource, HikariCP configuration, database URL, credentials, and connection lifecycle**.

The `identity-service` utilizes **HikariCP**, the industry standard high-performance JDBC connection pool, fine-tuned for PostgreSQL 17 workloads and schema isolation.

---

## 1. HikariCP Pool Configuration

### Configuration Snippet (`application.yml`):
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/ecommerce?currentSchema=identity
    username: postgres
    password: Anish
    driver-class-name: org.postgresql.Driver
    hikari:
      pool-name: IdentityHikariPool
      maximum-pool-size: 20
      minimum-idle: 5
      idle-timeout: 300000        # 5 minutes
      max-lifetime: 1800000        # 30 minutes
      connection-timeout: 30000    # 30 seconds
      leak-detection-threshold: 20000 # 20 seconds
      schema: identity
```

---

## 2. Parameter Tuning Rationale

| Parameter | Recommended Setting | Rationale |
| :--- | :---: | :--- |
| **`maximum-pool-size`** | `20` (Dev) / `50` (Prod) | Sized according to the standard formula: $\text{pool} = (2 \times \text{CPU cores}) + \text{disk spindles}$. Prevents connection thrashing on the PostgreSQL engine. |
| **`minimum-idle`** | `5` (Dev) / `10` (Prod) | Maintains a warm set of established connections to eliminate latency spikes during burst traffic. |
| **`connection-timeout`** | `30000` (30s) | The maximum time an application thread will wait for an available connection from the pool before failing with a `DataAccessConnectionException`. |
| **`idle-timeout`** | `300000` (5 min) | Retires excess idle connections that exceed `minimum-idle`, freeing memory and connection slots on PostgreSQL. |
| **`max-lifetime`** | `1800000` (30 min) | Closes and recreates connections every 30 minutes to prevent resource degradation, firewall state timeout drops, or memory leaks on long-lived connections. |
| **`leak-detection-threshold`**| `20000` (20s) | Emits a stack trace warning if a database connection is borrowed and not returned to the pool within 20 seconds, catching unclosed connections or runaway queries early. |

---

## 3. PostgreSQL Schema Isolation

All connections acquired from the pool are configured to operate directly within the `identity` schema via:
1. JDBC URL parameter: `?currentSchema=identity`
2. Hikari property: `spring.datasource.hikari.schema: identity`

This guarantees that:
- Unqualified table names (`iam_user`, `iam_role`) default to the `identity` schema.
- Accidental cross-schema reads or writes into other microservice domains (e.g. `catalog`, `orders`) are rejected by database permission boundaries.

---

## 4. Pool Monitoring & Observability

Connection pool metrics are exported via Spring Boot Actuator and Prometheus:

| Metric Name | Type | Description |
| :--- | :--- | :--- |
| `hikaricp.connections.active` | Gauge | Number of connections currently executing SQL statements. |
| `hikaricp.connections.idle` | Gauge | Number of established connections waiting in the pool. |
| `hikaricp.connections.pending` | Gauge | Number of HTTP threads currently blocked waiting for a connection. |
| `hikaricp.connections.max` | Gauge | Maximum allowed pool capacity. |
| `hikaricp.connections.creation` | Timer | Latency to establish a physical connection to PostgreSQL. |
