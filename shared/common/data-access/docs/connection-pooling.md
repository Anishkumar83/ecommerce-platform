# Connection Pooling & HikariCP Configuration Guide

The `data-access` library deliberately avoids configuring `DataSource` or `HikariDataSource`. The consuming service owns its connection pool, credentials, and sizing.

---

## 1. Why HikariCP Ownership Belongs to the Consuming Service

1. **Service Heterogeneity:** Microservices have different scaling characteristics. An API gateway or read-heavy catalog service needs many fast connections to read replicas, while an asynchronous message consumer needs a small pool of dedicated connections.
2. **Security & Credential Lifecycle:** Database credentials, secrets rotation (e.g. AWS Secrets Manager, HashiCorp Vault), and IAM database authentication must be configured per application, not embedded in a shared JAR.
3. **Multi-Tenancy & Routing:** Applications may route connections dynamically via `AbstractRoutingDataSource`.

---

## 2. Recommended Production HikariCP Configuration

Consuming services should define their `DataSource` in `application.yml` following these production-hardened baselines:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:${DB_PORT:5432}/${DB_NAME:ecommerce_db}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
    driver-class-name: org.postgresql.Driver
    type: com.zaxxer.hikari.HikariDataSource
    hikari:
      pool-name: ECommerce-HikariPool
      # Pool Sizing
      maximum-pool-size: 20
      minimum-idle: 10
      # Timeouts
      connection-timeout: 30000       # 30 seconds to acquire connection
      idle-timeout: 600000            # 10 minutes before idle connection retired
      max-lifetime: 1800000           # 30 minutes max connection lifetime
      # Safety & Diagnostics
      leak-detection-threshold: 5000  # Log warning if connection held > 5 seconds
      validation-timeout: 5000        # 5 seconds connection test
      auto-commit: false              # Prevent implicit autocommit
```

---

## 3. HikariCP Pool Sizing Formula

Follow the official formula recommended by PostgreSQL and HikariCP maintainers:

$$\text{connections} = ((\text{core count} \times 2) + \text{effective spindle count})$$

For cloud instances using NVMe SSD storage:
- A 4-core database server: pool size $\approx (4 \times 2) + 1 = 9$ to $12$ connections per service instance.
- Avoid allocating hundreds of connections per microservice; large pool sizes cause CPU cache thrashing and context switching on database servers.

---

## 4. Connection Leak Detection

Setting `leak-detection-threshold: 5000` (5 seconds) instructs HikariCP to log an exception with a full stack trace if any service method holds a database connection longer than 5 seconds without closing it. This instantly pinpoints unclosed result sets or slow external API calls occurring inside active database transactions.
