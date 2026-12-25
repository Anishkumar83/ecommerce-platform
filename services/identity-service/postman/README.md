# Identity Service - Postman Collection & Environment Guide

This directory contains the production-ready Postman collection and environment definition for the **Identity Service**.

## Files

- [`Identity-Service.postman_collection.json`](./Identity-Service.postman_collection.json): Contains all **23 POST-only REST endpoints** organized into 5 logical feature groups.
- [`Identity-Service-Local.postman_environment.json`](./Identity-Service-Local.postman_environment.json): Environment variables pre-configured for local development (`http://localhost:8081`).

---

## 1. Quick Import Guide

1. Open **Postman**.
2. Click **Import** (top left).
3. Drag and drop both files:
   - `Identity-Service.postman_collection.json`
   - `Identity-Service-Local.postman_environment.json`
4. In the top-right environment selector, select **Identity Service (Local Dev)**.

---

## 2. Environment Variables

| Variable | Description | Initial Value (Local) | Auto-Populated By |
| :--- | :--- | :--- | :--- |
| `baseUrl` | Microservice host & port | `http://localhost:8081` | Manual |
| `username` | Seeded admin username | `admin` | Manual |
| `password` | Admin credentials | `Admin#Secure2026!` | Manual |
| `deviceId` | Client device identifier | `postman-desktop-client` | Manual |
| `accessToken` | Short-lived JWT Bearer token (15m) | *Empty* | `POST /api/v1/auth/login`, `refresh-token` |
| `refreshToken` | Long-lived opaque token (7 days) | *Empty* | `POST /api/v1/auth/login`, `refresh-token` |
| `userReferenceId` | Logged-in user's Reference ID | *Empty* | `POST /api/v1/auth/login` |
| `createdUserReferenceId`| Last created user's Reference ID | *Empty* | `POST /api/v1/users/create` |
| `roleCode` | Target role code for assignment | `PLATFORM_ADMIN` | Manual |
| `createdRoleCode` | Last created role code | `STORE_MANAGER` | `POST /api/v1/roles/create` |
| `permissionCode` | Target permission code | `USER_READ` | Manual |
| `createdPermissionCode`| Last created permission code | `ORDER_CANCEL` | `POST /api/v1/permissions/create` |
| `sessionReferenceId` | Target user session Reference ID | *Empty* | `POST /api/v1/sessions/search` |
| `resetToken` | Password reset token | *Empty* | Manual / Email simulation |

---

## 3. Automated Token & Variable Chaining

The collection is designed to eliminate manual copying and pasting:

1. **`POST /api/v1/auth/login`**:
   - Executes a test script upon successful response (HTTP 200).
   - Automatically parses `response.data.accessToken` and stores it into `{{accessToken}}`.
   - Automatically parses `response.data.refreshToken` and stores it into `{{refreshToken}}`.
   - Automatically parses `response.data.user.referenceId` and stores it into `{{userReferenceId}}`.
2. **`POST /api/v1/auth/refresh-token`**:
   - Rotates the refresh token and automatically refreshes `{{accessToken}}` and `{{refreshToken}}`.
3. **`POST /api/v1/users/create`**:
   - Automatically parses `response.data.referenceId` and sets `{{createdUserReferenceId}}` for subsequent role assignment or status updates.
4. **`POST /api/v1/sessions/search`**:
   - Automatically extracts the first session's `sessionReferenceId` and stores it into `{{sessionReferenceId}}` for testing session revocation.

---

## 4. API Groups & Endpoint Catalog

All 23 endpoints strictly adhere to the platform's **POST-only architecture**:

### Group 1: Authentication & Tokens (`/api/v1/auth`)
- `POST /api/v1/auth/login`: Authenticate and issue JWT + refresh token.
- `POST /api/v1/auth/refresh-token`: Rotate refresh token with reuse detection.
- `POST /api/v1/auth/validate-token`: Inspect and validate JWT signature & claims.
- `POST /api/v1/auth/logout`: Invalidate refresh token (single or all sessions).
- `POST /api/v1/auth/forgot-password`: Request password reset instructions.
- `POST /api/v1/auth/reset-password`: Confirm password reset with token & history check.

### Group 2: User Management (`/api/v1/users`)
- `POST /api/v1/users/create`: Register user account with BCrypt cost 12.
- `POST /api/v1/users/search`: Paginated user search with status filtering.
- `POST /api/v1/users/detail`: Query user by `referenceId`, `username`, or `email`.
- `POST /api/v1/users/update-status`: Update status with optimistic locking (`expectedVersion`).
- `POST /api/v1/users/roles`: List assigned roles for a user.
- `POST /api/v1/users/assign-role`: Assign role to user account.
- `POST /api/v1/users/revoke-role`: Revoke role from user account.

### Group 3: Role Management (`/api/v1/roles`)
- `POST /api/v1/roles/create`: Create new IAM role definition.
- `POST /api/v1/roles/search`: Paginated role search.
- `POST /api/v1/roles/detail`: Query role metadata and associated permissions.
- `POST /api/v1/roles/assign-permission`: Map fine-grained permission to role.
- `POST /api/v1/roles/revoke-permission`: Unlink permission from role.

### Group 4: Permission Management (`/api/v1/permissions`)
- `POST /api/v1/permissions/create`: Register new permission (resource + action).
- `POST /api/v1/permissions/search`: Paginated permission search.
- `POST /api/v1/permissions/detail`: Query permission details by code or reference ID.

### Group 5: Session Management (`/api/v1/sessions`)
- `POST /api/v1/sessions/search`: Search active sessions with IP and user-agent metadata.
- `POST /api/v1/sessions/revoke`: Terminate a specific user session by Reference ID.

---

## 5. Standard Headers Sent by Every Request

Every request in this collection sends:
- `Content-Type: application/json`
- `X-Correlation-Id: {{$guid}}`: Dynamic UUID generated per request for distributed tracing across logs and database audit tables.
- `Authorization: Bearer {{accessToken}}`: Automatically included for all protected endpoints.
