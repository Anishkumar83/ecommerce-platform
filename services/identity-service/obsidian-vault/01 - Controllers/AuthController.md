---
title: AuthController
tags:
  - controller
  - authentication
  - rest-api
layer: presentation
implements: none
dependencies:
  - "[[AuthenticationService]]"
  - "[[GlobalExceptionHandler]]"
  - "[[CorrelationIdFilter]]"
status: production-ready
---

# 🛂 `AuthController`

The primary authentication entry point for the e-commerce platform. Handles login, token renewal, session invalidation, and password self-service recovery.

- **Source File**: `com.ecommerce.platform.identity.controller.AuthController`
- **Base Route**: `/api/v1/auth`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## 📌 Endpoints

### 1. `POST /api/v1/auth/login`
- **Request Body**: `LoginRequest` (`username`, `password`, `deviceId`)
- **Response**: `ApiResponse<LoginResponse>`
- **Delegates To**: `[[AuthenticationService]].login(...)`
- **Behavior**:
  - Extracts client IP (with `X-Forwarded-For` proxy inspection) and User-Agent.
  - Returns JWT `accessToken` (15m validity) and `refreshToken` (7 days validity).
  - Emits audit log via `[[AuditService]]`.

### 2. `POST /api/v1/auth/refresh-token`
- **Request Body**: `RefreshTokenRequest` (`refreshToken`, `deviceId`)
- **Response**: `ApiResponse<LoginResponse>`
- **Delegates To**: `[[AuthenticationService]].refreshToken(...)`
- **Behavior**:
  - Validates and rotates the token via `[[TokenService]]`.
  - Reusing a previously rotated token triggers immediate revocation of all user tokens!

### 3. `POST /api/v1/auth/logout`
- **Request Body**: `LogoutRequest` (`refreshToken`, `allSessions`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[AuthenticationService]].logout(...)`
- **Behavior**:
  - If `allSessions == false`: invalidates the specific token.
  - If `allSessions == true`: revokes all active refresh tokens and active user sessions.

### 4. `POST /api/v1/auth/validate-token`
- **Request Body**: `ValidateTokenRequest` (`token`)
- **Response**: `ApiResponse<TokenValidationResponse>`
- **Delegates To**: `[[AuthenticationService]].validateToken(...)`
- **Behavior**:
  - Verifies HMAC-SHA256 signature using `[[JwtTokenProvider]]`.
  - Returns `valid: true/false`, `username`, `userReferenceId`, `roles`, `permissions`, and expiration timestamp.

### 5. `POST /api/v1/auth/forgot-password`
- **Request Body**: `ForgotPasswordRequest` (`usernameOrEmail`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[AuthenticationService]].forgotPassword(...)`
- **Behavior**:
  - Silently handles non-existent users (prevents account enumeration attacks).
  - Generates a 15-minute reset token via `[[PasswordService]]`.

### 6. `POST /api/v1/auth/reset-password`
- **Request Body**: `ResetPasswordRequest` (`resetToken`, `newPassword`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[AuthenticationService]].resetPassword(...)`
- **Behavior**:
  - Checks password policy & last 5 historical passwords.
  - Marks reset token as used and updates user credentials.

---

## 🔗 Related Components
- Service: [[AuthenticationService]]
- Security: [[JwtTokenProvider]], [[SecurityConfig]], [[CorrelationIdFilter]]
- Repositories: [[UserRepository]], [[RefreshTokenRepository]]
- Postman Collection: [[API Endpoints Directory]]
