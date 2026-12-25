---
title: Test Suite Catalog
tags:
  - testing
  - junit5
  - verification
layer: qa
status: production-ready
---

# 🧪 Automated Test Suite Catalog (59 / 59 Passed)

Executed via:
```powershell
.\gradlew.bat test
```

---

## 📊 Test Catalog by Class

| Test Class | Category | Test Count | Key Scenarios Verified |
| :--- | :--- | :--- | :--- |
| `AuthControllerTest` | Controller Slice | 3 | POST /login 200, forgot-password 200, **GET rejection with 405 Method Not Allowed**. |
| `UserControllerTest` | Controller Slice | 2 | POST /create 200, **GET rejection with 405 Method Not Allowed**. |
| `RoleControllerTest` | Controller Slice | 2 | POST /create 200, **GET rejection with 405 Method Not Allowed**. |
| `PermissionControllerTest`| Controller Slice| 3 | POST /create 200, POST /detail 200, **GET rejection with 405**. |
| `SessionControllerTest` | Controller Slice | 3 | POST /search 200, POST /revoke 200, **GET rejection with 405**. |
| `GlobalExceptionHandlerTest`| Exception Slice | 4 | 404 on NotFound, 401 on AuthFailed, 409 on Conflict, 423 on Locked. |
| `CorrelationIdFilterTest`| Filter Unit | 2 | Header extraction, UUID fallback, MDC binding, ThreadLocal cleanup. |
| `JwtAuthenticationFilterTest`| Filter Unit | 2 | Bearer token validation, SecurityContext population, anonymous pass-through. |
| `JwtTokenProviderTest` | Security Unit | 2 | Token signing, claims extraction, tampering rejection. |
| `AuthenticationServiceTest`| Service Unit | 5 | Valid credentials, locked account rejection, 5-attempt lockout, token validation, user not found. |
| `PasswordServiceTest` | Service Unit | 11 | Complexity checks (uppercase, lowercase, digit, special, length), 5-password history check, reset token expiry. |
| `TokenServiceTest` | Service Unit | 4 | RTR token rotation, token persistence, token expiry, **token reuse attack defense**. |
| `UserServiceTest` | Service Unit | 6 | User creation, duplicate username/email, status update, OCC conflict. |
| `RoleServiceTest` | Service Unit | 4 | Role creation, duplicate code rejection, permission assignment/revocation. |
| `PermissionServiceTest`| Service Unit | 3 | Permission creation, duplicate rejection, detail query. |
| `ReferenceIdGeneratorTest`| Utility Unit | 3 | Format matching, prefix validation, multi-threaded concurrency uniqueness. |
| `TokenHashUtilTest` | Utility Unit | 3 | SHA-256 consistency, different inputs, null/empty rejection. |

**Total Tests**: **59 Tests** (100% Pass Rate).
