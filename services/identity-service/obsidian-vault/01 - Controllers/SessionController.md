---
title: SessionController
tags:
  - controller
  - session-management
  - security
layer: presentation
implements: none
dependencies:
  - "[[SessionService]]"
status: production-ready
---

# 📱 `SessionController`

Provides session visibility and revocation controls across user devices.

- **Source File**: `com.ecommerce.platform.identity.controller.SessionController`
- **Base Route**: `/api/v1/sessions`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## 📌 Endpoints

### 1. `POST /api/v1/sessions/search`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN') or #request.userReferenceId == authentication.principal.referenceId")`
- **Request Body**: `SessionSearchRequest` (`userReferenceId`, `page`, `size`, `statusCode`)
- **Response**: `ApiResponse<PageDto<SessionResponse>>`
- **Delegates To**: `[[SessionService]].searchSessions(...)`
- **Notes**: Supports self-service inspection (users can query their own sessions) or administrative oversight.

### 2. `POST /api/v1/sessions/revoke`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN') or #request.userReferenceId == authentication.principal.referenceId")`
- **Request Body**: `RevokeSessionRequest` (`sessionReferenceId`, `userReferenceId`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[SessionService]].revokeSession(...)`
- **Notes**: Explicitly terminates an active device session without requiring the user to change passwords.

---

## 🔗 Related Components
- Service: [[SessionService]]
- Domain Model: [[IamUserSession]]
- Repositories: [[UserSessionRepository]], [[UserRepository]]
- Postman Collection: [[API Endpoints Directory]]
