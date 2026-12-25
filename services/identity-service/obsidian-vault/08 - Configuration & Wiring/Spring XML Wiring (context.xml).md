---
title: Spring XML Wiring (context.xml)
tags:
  - configuration
  - spring-xml
  - dependency-injection
layer: infrastructure
status: production-ready
---

# ⚙️ Spring XML Wiring (`context.xml`)

Location: `src/main/resources/context.xml`
Loaded by: `@ImportResource("classpath:context.xml")` on `IdentityServiceApplication.java`

---

## 💎 Zero Constructor Injection Tenet

All beans in `identity-service` are wired via **property / setter injection**, adhering to the platform's architectural rule:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
           http://www.springframework.org/schema/beans/spring-beans.xsd">

    <!-- 1. Password Encoder -->
    <bean id="passwordEncoder" class="org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder">
        <constructor-arg value="12"/>
    </bean>

    <!-- 2. Repositories (Injected with QueryExecutor from common:data-access) -->
    <bean id="userRepository" class="com.ecommerce.platform.identity.repository.UserRepositoryImpl">
        <property name="queryExecutor" ref="queryExecutor"/>
        <property name="jdbcTemplate" ref="jdbcTemplate"/>
    </bean>

    <!-- 3. Domain Services (Injected with Repositories and Sister Services) -->
    <bean id="authenticationService" class="com.ecommerce.platform.identity.service.AuthenticationServiceImpl">
        <property name="userRepository" ref="userRepository"/>
        <property name="roleRepository" ref="roleRepository"/>
        <property name="permissionRepository" ref="permissionRepository"/>
        <property name="refreshTokenRepository" ref="refreshTokenRepository"/>
        <property name="tokenService" ref="tokenService"/>
        <property name="passwordService" ref="passwordService"/>
        <property name="sessionService" ref="sessionService"/>
        <property name="auditService" ref="auditService"/>
        <property name="jwtTokenProvider" ref="jwtTokenProvider"/>
    </bean>

    <!-- 4. REST Controllers (Injected with Services) -->
    <bean id="authController" class="com.ecommerce.platform.identity.controller.AuthController">
        <property name="authenticationService" ref="authenticationService"/>
    </bean>
</beans>
```

---

## 🔗 Related Components
- [[Application Profiles & Properties]]
- [[Data-Access Integration]]
- Services: [[AuthenticationService]], [[UserService]], [[RoleService]]
