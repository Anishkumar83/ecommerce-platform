---
title: ApiResponse Envelope
tags:
  - dto
  - contract
  - response
layer: presentation
status: production-ready
---

# 📦 `ApiResponse<T>` Standard Envelope

Every API response from the Identity Service is wrapped in a uniform envelope.

- **Class**: `com.ecommerce.platform.identity.dto.response.ApiResponse<T>`

---

## 📋 JSON Structure

```json
{
  "executionId": "e30e7df6-728b-4a55-87c2-5501ba1e05a8",
  "correlationId": "09873d61-b5ea-4d05-b043-441d40a1b632",
  "success": true,
  "code": "SUCCESS",
  "message": "User logged in successfully",
  "data": { ... },
  "timestamp": "2026-09-26T17:30:00Z"
}
```

---

## 📌 Envelope Field Specifications

| Field | Type | Description |
| :--- | :--- | :--- |
| `executionId` | `String` (UUID) | Unique identifier generated per HTTP invocation for server diagnostics. |
| `correlationId` | `String` (UUID) | Distributed tracing correlation ID extracted from `X-Correlation-Id` or newly generated. |
| `success` | `boolean` | `true` if request completed without error, `false` otherwise. |
| `code` | `String` | Domain result or error code (e.g. `SUCCESS`, `RESOURCE_NOT_FOUND`, `ACCOUNT_LOCKED`, `UNAUTHORIZED`). |
| `message` | `String` | Human-readable outcome summary. |
| `data` | `T` | Generic typed response payload (or `null` for mutation actions). |
| `timestamp` | `Instant` | UTC ISO-8601 execution timestamp. |

---

## 🚦 Error Code Matrix

Managed by [[GlobalExceptionHandler]]:

| HTTP Status | Error Code | Example Trigger Condition |
| :--- | :--- | :--- |
| **400 Bad Request** | `BAD_REQUEST` | Validation error (e.g. blank field), missing required identifier |
| **400 Bad Request** | `PASSWORD_POLICY_VIOLATION` | Password does not satisfy complexity or matches last 5 passwords |
| **401 Unauthorized** | `AUTHENTICATION_FAILED` | Incorrect username or password |
| **401 Unauthorized** | `INVALID_TOKEN` | Tampered, expired, or revoked refresh/JWT token |
| **403 Forbidden** | `ACCESS_DENIED` | Missing required role or permission |
| **404 Not Found** | `RESOURCE_NOT_FOUND` | User, Role, Permission, or Session does not exist |
| **405 Method Not Allowed** | `METHOD_NOT_ALLOWED` | Any non-POST HTTP request (GET, PUT, DELETE, PATCH) |
| **409 Conflict** | `RESOURCE_ALREADY_EXISTS` | Duplicate username, email, role code, or permission code |
| **409 Conflict** | `OPTIMISTIC_LOCK_CONFLICT`| Version mismatch on update (`expectedVersion != version_nbr`) |
| **423 Locked** | `ACCOUNT_LOCKED` | Account locked due to 5 consecutive failed login attempts |
| **500 Internal Error** | `DATABASE_ERROR` | Database transient failure (without leaking SQL query or table names) |
| **500 Internal Error** | `INTERNAL_SERVER_ERROR` | Unhandled runtime exception |
