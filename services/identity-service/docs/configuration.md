# Identity Service - Configuration Reference Guide

This document outlines all externalized configurations, profiles, environment variable overrides, and XML bean wiring definitions used in the `identity-service`.

---

## 1. Complete Property Reference Table

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `server.port` | `int` | `8081` | HTTP port on which the Identity Service listens. |
| `server.servlet.context-path` | `String` | `/` | Base servlet context path. |
| `spring.application.name` | `String` | `identity-service` | Microservice identifier for Eureka/Consul and logging. |
| `spring.main.allow-bean-definition-overriding`| `boolean` | `true` | Allows XML bean definitions from `context.xml` to configure service beans. |
| `spring.profiles.active` | `String` | `dev` | Default active Spring profile (`dev`, `test`, `prod`). |
| `spring.datasource.url` | `String` | `jdbc:postgresql://localhost:5432/ecommerce?currentSchema=identity` | PostgreSQL JDBC connection URL specifying the schema. |
| `spring.datasource.username` | `String` | `postgres` | Database user credentials. |
| `spring.datasource.password` | `String` | `Anish` | Database password. |
| `spring.datasource.driver-class-name` | `String` | `org.postgresql.Driver` | JDBC driver class. |
| `spring.datasource.hikari.pool-name` | `String` | `IdentityHikariPool` | Thread/pool name for connection monitoring. |
| `spring.datasource.hikari.maximum-pool-size` | `int` | `20` | Maximum connections allowed in the pool (50 in prod). |
| `spring.datasource.hikari.minimum-idle` | `int` | `5` | Minimum idle connections maintained in pool (10 in prod). |
| `spring.datasource.hikari.connection-timeout` | `long` | `30000` | Max milliseconds to wait for a connection from pool before timing out. |
| `spring.datasource.hikari.idle-timeout` | `long` | `300000` | Max milliseconds a connection can sit idle before retirement (5 min). |
| `spring.datasource.hikari.max-lifetime` | `long` | `1800000` | Max lifetime of a connection in milliseconds (30 min). |
| `spring.datasource.hikari.schema` | `String` | `identity` | Default schema set on physical connections. |
| `spring.flyway.enabled` | `boolean` | `true` | Enables automatic schema migrations upon service startup. |
| `spring.flyway.schemas` | `String` | `identity` | Schema managed by Flyway. |
| `spring.flyway.default-schema` | `String` | `identity` | Default schema for Flyway schema history table. |
| `spring.flyway.locations` | `String` | `classpath:db/migration` | Filesystem/classpath location of migration SQL scripts. |
| `spring.flyway.baseline-on-migrate` | `boolean` | `true` | Baselines existing schema if uninitialized. |
| `jwt.secret` | `String` | `c2VjdXJlX2lkZW50aXR5...` | Base64-encoded secret key used to sign HMAC-SHA256 JWT tokens. |
| `jwt.access-token-expiration-seconds` | `long` | `900` | Access token lifespan in seconds (15 minutes). |
| `jwt.refresh-token-expiration-seconds` | `long` | `604800` | Refresh token lifespan in seconds (7 days). |
| `data-access.cache.enabled` | `boolean` | `true` | Enables caching layer in `common:data-access`. |
| `data-access.cache.default-ttl-seconds` | `int` | `300` | Default cache TTL (5 minutes). |
| `data-access.retry.max-attempts` | `int` | `3` | Maximum retry attempts for transient database glitches. |
| `data-access.retry.multiplier` | `double` | `2.0` | Exponential backoff multiplier. |

---

## 2. Environment Variables & Production Overrides

For cloud deployment (Docker, Kubernetes, AWS ECS), configure using standard 12-factor environment variables:

| Environment Variable | Target Property | Recommended Production Setting |
| :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | `spring.profiles.active` | `prod` |
| `SERVER_PORT` | `server.port` | `8080` (or container internal port) |
| `DB_URL` | `spring.datasource.url` | `jdbc:postgresql://db-identity.internal:5432/ecommerce?currentSchema=identity&ssl=true` |
| `DB_USER` | `spring.datasource.username` | Vault/Secret-injected username |
| `DB_PASSWORD` | `spring.datasource.password` | Vault/Secret-injected password |
| `JWT_SECRET` | `jwt.secret` | 256-bit+ cryptographically secure secret key |
| `DB_POOL_MAX` | `spring.datasource.hikari.maximum-pool-size` | `50` |
| `DB_POOL_MIN_IDLE` | `spring.datasource.hikari.minimum-idle` | `10` |

---

## 3. Spring XML Configuration Architecture (`context.xml`)

To adhere to the strict constraint **"DO NOT USE CONSTRUCTOR INJECTION"**, bean instantiation and dependency wiring are managed declaratively in [`src/main/resources/context.xml`](file:///D:/ecommerce-platform/services/identity-service/src/main/resources/context.xml).

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
                           http://www.springframework.org/schema/beans/spring-beans.xsd">

    <!-- Repositories: Injected with common:data-access executors -->
    <bean id="userRepository" class="com.ecommerce.platform.identity.repository.UserRepositoryImpl">
        <property name="jdbcQueryExecutor" ref="jdbcQueryExecutor"/>
        <property name="jdbcUpdateExecutor" ref="jdbcUpdateExecutor"/>
        <property name="paginationExecutor" ref="paginationExecutor"/>
    </bean>

    <!-- Services: Injected via setters -->
    <bean id="userService" class="com.ecommerce.platform.identity.service.UserServiceImpl">
        <property name="userRepository" ref="userRepository"/>
        <property name="roleRepository" ref="roleRepository"/>
        <property name="roleService" ref="roleService"/>
        <property name="passwordService" ref="passwordService"/>
        <property name="auditService" ref="auditService"/>
    </bean>

    <!-- Controllers: Injected with domain services -->
    <bean id="userController" class="com.ecommerce.platform.identity.controller.UserController">
        <property name="userService" ref="userService"/>
    </bean>

</beans>
```

This ensures:
1. Spring never uses reflection on parameterized constructors.
2. Circular dependency vulnerabilities are eliminated.
3. Every bean's dependencies are transparently documented in a single readable configuration artifact.

## Mail

| Variable | Default | Meaning |
|---|---|---|
| `MAIL_HOST` | empty | SMTP server. Without it, mails are written as text files to `MAIL_FOLDER` |
| `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | `587`, empty, empty | STARTTLS is used when the server offers it |
| `MAIL_FROM` | `no-reply@localhost` | Sender |
| `MAIL_FOLDER` | `dev-mail` | Development only. Ignored by git, because it holds codes |
| `SHOP_NAME`, `SHOP_URL`, `OFFICE_URL` | `Sorvane`, `http://localhost:4300`, `http://localhost:4200` | Used in the mails |
| `TRUSTED_PROXIES` | empty | Our own proxies, see security.md |
