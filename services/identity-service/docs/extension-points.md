# Identity Service - Extension Points & Integration Guide

## Overview

The `identity-service` is designed to be cleanly extensible for future enterprise capabilities (such as multi-factor authentication, third-party SSO/OAuth2, and event-driven streaming) without violating existing domain boundaries or breaking architectural contracts.

---

## 1. The IAM vs Party Service Boundary

A critical architectural rule of the platform is the **strict separation between Identity (IAM) and Party (Business Profiles)**:

```
+-----------------------------------+       +-----------------------------------+
|     IDENTITY SERVICE (IAM)        |       |          PARTY SERVICE            |
|                                   |       |                                   |
|  - Credentials (Passwords, Salts) |       |  - Customer Profiles              |
|  - JWT & Refresh Tokens           |       |  - Seller / Merchant Information  |
|  - Platform Roles:                | ----> |  - Creator / Influencer Details   |
|    - PLATFORM_ADMIN               |       |  - Partner Company Profiles       |
|    - PLATFORM_OPERATOR            |       |  - Physical Addresses & Kyc       |
|    - SUPPORT                      |       |  - Billing Info & Contact Phone   |
+-----------------------------------+       +-----------------------------------+
       ^                                                   ^
       |                                                   |
       +=================[ userReferenceId ]===============+
```

### Invariants:
1. `identity-service` does NOT contain tables for `CUSTOMER`, `SELLER`, `CREATOR`, or `PARTNER` parties themselves, but seeds RBAC permission codes including `PARTY_*`, `PRODUCT_*`, `ORDER_*`, and `CAMPAIGN_*` for use by other services. The service's business role definitions (e.g., `SELLER_ADMIN`, `CREATOR_ADMIN`) include permissions tied to these domain concepts.
2. Downstream services reference users exclusively via the immutable, public `userReferenceId` (e.g. `USR20260926101500AB12CD34`).
3. If an account is suspended or locked in `identity-service`, token generation fails, immediately locking out the user across all downstream business domains.

---

## 2. Extension Point SPIs

### 2.1 Multi-Factor Authentication (MFA) & WebAuthn / Passkeys
The `AuthenticationService` interface can be extended with an MFA step without altering the core token generation pipeline:
```
LoginRequest -> Validate Credentials -> Return PRE_AUTH_TOKEN -> Challenge MFA -> Issue Final JWT
```

### 2.2 External Identity Providers (SSO / OAuth2 / OIDC)
For federated authentication (Google, Apple, Microsoft, Okta):
- Create an `ExternalIdentityProvider` handler.
- Map external subject claims to an internal `IamUser` reference.
- Delegate to `TokenService` and `JwtTokenProvider` to issue platform-standard JWTs and sessions.

### 2.3 Event-Driven Audit Streaming (Kafka / RabbitMQ)
Currently, `AuditServiceImpl` persists events directly to PostgreSQL (`iam_auth_audit`).
To publish audit events to Apache Kafka or AWS EventBridge:
1. Implement an `AuditEventPublisher` interface.
2. In `AuditServiceImpl.logAuthEvent(...)`, invoke the publisher asynchronously (e.g., using Spring `@Async` or outbox pattern).
3. Downstream fraud-detection systems consume the event stream in real-time.

### 2.4 Custom JWT Claims Enrichment
To add custom platform claims (e.g. user locale, organization ID, security tier) into JWT tokens:
- Inject a `JwtClaimsEnricher` into `JwtTokenProvider`.
- Enrich claims dynamically during `generateAccessToken(...)`.
