# Identity Service - Error Handling Guide

## Overview

The `identity-service` employs a centralized, robust, and secure error-handling architecture orchestrated by [`GlobalExceptionHandler`](file:///D:/ecommerce-platform/services/identity-service/src/main/java/com/ecommerce/platform/identity/exception/GlobalExceptionHandler.java).

All error responses across all 23 endpoints strictly conform to the standardized `ApiResponse<T>` envelope, guaranteeing predictable consumption for API clients and frontend applications while strictly prohibiting information leakage (e.g. database schema details, SQL syntax, or internal stack traces).

---

## 1. Standard Error Response Envelope

Every error response returned by the service adheres to the following contract:

```json
{
  "success": false,
  "code": "ACCOUNT_LOCKED",
  "message": "Maximum login attempts exceeded. Account is locked for 15 minutes.",
  "data": null,
  "executionId": "8f38c642-4f38-4e89-8dcf-33679da16d99",
  "correlationId": "corr-c724-42b7-a309-887766554433",
  "timestamp": "2026-09-26T11:00:21.450Z"
}
```

### Traceability Fields:
- **`correlationId`**: Cross-service distributed tracing ID (received via `X-Correlation-Id` or newly generated).
- **`executionId`**: Unique identifier for this specific request execution, logged in server logs for instant triage.
- **`code`**: Machine-readable domain error code.
- **`message`**: Human-readable, localized message safe for display to users.

---

## 2. Complete Exception Mapping Matrix

| Exception Class | HTTP Status | Response `code` | Scenario & Rationale |
| :--- | :---: | :--- | :--- |
| `ResourceNotFoundException` | `404 Not Found` | `RESOURCE_NOT_FOUND` | Requested entity (User, Role, Permission, Session) does not exist. |
| `ResourceAlreadyExistsException` | `409 Conflict` | `RESOURCE_ALREADY_EXISTS` | Unique constraint conflict (e.g. duplicate username, email, or role code). |
| `AuthenticationFailedException`| `401 Unauthorized` | `AUTHENTICATION_FAILED` | Bad password, inactive account, or missing credentials. Safe generic message. |
| `InvalidTokenException` | `401 Unauthorized` | `INVALID_TOKEN` | Expired, tampered, or replayed refresh token / reset token. |
| `AccountLockedException` | `423 Locked` | `ACCOUNT_LOCKED` | Account temporarily locked after 5 consecutive failed login attempts. |
| `PasswordPolicyException` | `400 Bad Request` | `PASSWORD_POLICY_VIOLATION` | Password does not meet complexity rules or was used in the last 5 passwords. |
| `OptimisticLockException` | `409 Conflict` | `CONCURRENT_MODIFICATION` | Update failed because version in database did not match the expected version. |
| `HttpRequestMethodNotSupportedException`| `405 Method Not Allowed` | `METHOD_NOT_ALLOWED` | **POST-Only Enforcement**: Rejects non-POST HTTP calls (GET, PUT, DELETE, etc.). |
| `AccessDeniedException` | `403 Forbidden` | `FORBIDDEN` | Authenticated principal lacks required authority (`USER_CREATE`, `PLATFORM_ADMIN`, etc.). |
| `MethodArgumentNotValidException` | `400 Bad Request` | `VALIDATION_ERROR` | Request body failed Jakarta `@Valid` constraints. Combines all field errors. |
| `BadRequestException` | `400 Bad Request` | `BAD_REQUEST` | Malformed parameters or illegal business argument. |
| `PlatformDataAccessException` | `500 Internal Server Error` | `DATABASE_ERROR` | Database operation failure. **Sanitized**: Zero SQL or connection secrets leaked. |
| `Exception` | `500 Internal Server Error` | `INTERNAL_SERVER_ERROR` | Unexpected fallback error. Sanitized message: "An unexpected internal error occurred." |

---

## 3. Information Leakage Prevention & Security Hardening

1. **Database Obfuscation**:
   When a `DataAccessException` or `PlatformDataAccessException` is caught from `common:data-access`, the full SQL statement and PostgreSQL error code are logged internally at `ERROR` level along with the `executionId` and `correlationId`. The client receives ONLY:
   ```json
   {
     "success": false,
     "code": "DATABASE_ERROR",
     "message": "A database error occurred. Please try again later.",
     "executionId": "b18bcf5c-15a0-4034-8c46-ea901bbef45c",
     "correlationId": "8f2a969e-561b-4171-8bc9-937d3839218d"
   }
   ```
2. **Credential Stuffing & Timing Defense**:
   When authenticating or requesting a password reset, non-existent usernames return generic failure responses rather than distinct user-enumeration messages to prevent attackers from discovering valid usernames.
3. **No Stack Traces**:
   `server.error.include-stacktrace: never` is strictly enforced. Stack traces never leave the server boundary.
