---
title: Application Profiles and Properties
tags:
  - configuration
  - spring-boot
  - profiles
layer: infrastructure
status: production-ready
---

# ⚙️ Application Profiles & Externalized Configuration

Configuration files are located in `src/main/resources/`:

- `application.yml` (Base configuration & defaults)
- `application-dev.yml` (Local PostgreSQL development)
- `application-test.yml` (Unit & slice testing configuration)
- `application-prod.yml` (Hardened production deployment)

---

## 📋 Property Matrix

| Property Key | Default / Dev Value | Description |
| :--- | :--- | :--- |
| `server.port` | `8081` | Microservice HTTP listening port. |
| `spring.datasource.url` | `jdbc:postgresql://localhost:5432/ecommerce?currentSchema=identity` | PostgreSQL JDBC connection string with schema isolation. |
| `spring.datasource.username` | `postgres` | Database username. |
| `spring.datasource.password` | `Anish` | Database password. |
| `spring.datasource.hikari.maximum-pool-size` | `20` | HikariCP pool capacity. |
| `spring.datasource.hikari.minimum-idle` | `5` | Minimum idle connection count. |
| `spring.flyway.schemas` | `identity` | Target schema for Flyway migrations. |
| `security.jwt.secret` | *(64-byte HMAC Secret)* | Signing key for JWT token generation and verification. |
| `security.jwt.expiration-seconds` | `900` (15 minutes) | JWT access token lifetime. |
| `security.jwt.refresh-expiration-seconds` | `604800` (7 days) | Refresh token lifetime. |
| `security.lockout.max-attempts` | `5` | Failed login attempt threshold before lockout. |
| `security.lockout.duration-seconds`| `900` (15 minutes) | Account lock duration. |
