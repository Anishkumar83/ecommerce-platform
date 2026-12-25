# E-Commerce Platform — Enterprise Frontend UI System

A modern, elegant, minimal, premium-looking Angular 21 frontend and reusable design system built for the personal full-stack E-Commerce Platform.

The **Identity Service** backend is its first consumer, but all foundational design system tokens, utility mixins, and shared UI components are built domain-agnostic to power future platform services (Party, Product, Order, Inventory, Payment, Campaigns).

---

## 1. Architecture Flow

```text
                    E-COMMERCE PLATFORM UI
                             │
                     ┌───────┴────────┐
                     │  Reusable UI   │ (Design System, Tokens, Pure SCSS,
                     │    System      │  Business-Agnostic Components)
                     └───────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
     Identity              Party              Product
  (1st Consumer)       (Future Consumer)   (Future Consumer)
        │
        ▼
 Identity Service Backend (http://localhost:8081)
 [100% POST-Only APIs across all 23 endpoints]
```

---

## 2. Technology Stack & Key Decisions

- **Framework**: Angular 21 (`@angular/cli@21.2.24`, Standalone Components, Signal-based reactivity, `@if`/`@for`/`@switch` control flow)
- **Styling Architecture**: **Strictly NO Tailwind CSS**. Pure SCSS modular architecture with CSS custom properties (`var(--...)`) for Light and Dark themes, subtle elevations, and clean typography.
- **Iconography**: Lucide SVG vector icons (`@lucide/angular`)
- **HTTP Client**: Functional interceptors (`provideHttpClient(withInterceptors([authInterceptor]))`), automatic JWT Bearer token attachment, mutex-protected 401 refresh rotation, and correlation ID injection.
- **Routing**: Lazy-loaded feature routes with `withViewTransitions()` and `withComponentInputBinding()`.
- **Testing**: Built-in Vitest test runner (`ng test --watch=false`), 22/22 unit tests passing.

---

## 3. Final Folder Structure

```text
frontend/
├── proxy.conf.json                      # Dev server proxy forwarding /api to http://localhost:8081
├── angular.json                         # Build & serve options with SCSS includePaths and proxy
├── package.json                         # Angular 21, Vitest, Lucide Angular
├── tsconfig.json                        # TypeScript strict configuration
│
└── src/
    ├── index.html                       # Base HTML with Inter font & viewport
    ├── main.ts                          # Bootstrap application with appConfig
    ├── styles.scss                      # Global style bundle exporting design system
    │
    ├── styles/                          # DESIGN SYSTEM TOKENS & SCSS MIXINS
    │   ├── _variables.scss              # CSS Variables (Light/Dark themes, colors, spacing, radius)
    │   ├── _typography.scss             # Typography scale, headings, paragraph, monospace
    │   ├── _layout.scss                 # Container, flexbox, CSS grid, surface card, dividers
    │   ├── _forms.scss                  # Button hierarchy (primary, secondary, ghost, danger), inputs
    │   ├── _tables.scss                 # Responsive tables, sticky header, hover rows
    │   ├── _animations.scss             # Keyframes (fadeIn, slideInUp, slideInRight, shimmer, spin)
    │   └── styles.scss                  # Barrel file forwarding SCSS modules
    │
    └── app/
        ├── app.ts                       # Root application component
        ├── app.html                     # Clean <router-outlet>
        ├── app.config.ts                # Router, HttpClient with authInterceptor, View Transitions
        ├── app.routes.ts                # App routes with lazy loading and Auth / Guest guards
        │
        ├── core/                        # CORE ENVELOPES, SERVICES & GUARDS
        │   ├── models/
        │   │   ├── api-response.model.ts# ApiResponse<T> and PageDto<T> envelopes
        │   │   └── identity.models.ts   # User, Role, Permission, Session, Audit, Preference models
        │   ├── services/
        │   │   ├── auth.service.ts      # Login, refresh token, token validation, logout, permissions
        │   │   ├── user.service.ts      # Pure POST client for /api/v1/users/*
        │   │   ├── role.service.ts      # Pure POST client for /api/v1/roles/*
        │   │   ├── permission.service.ts# Pure POST client for /api/v1/permissions/*
        │   │   ├── session.service.ts   # Pure POST client for /api/v1/sessions/*
        │   │   ├── audit.service.ts     # Audit client with Rule 40 compliance
        │   │   ├── preference.service.ts# Navigation mode & Theme state (Signals + localStorage)
        │   │   └── notification.service.ts# Toast notification queue
        │   ├── interceptors/
        │   │   └── auth.interceptor.ts  # Injects Bearer token, correlationId, handles 401 refresh
        │   └── guards/
        │       └── auth.guard.ts        # authGuard & guestGuard functional route guards
        │
        ├── shared/                      # REUSABLE COMPONENT & CARD LIBRARY
        │   ├── components/
        │   │   ├── status-badge/        # Semantic status badge (ACTIVE, INACTIVE, LOCKED, etc.)
        │   │   ├── page-header/         # Page title, subtitle, breadcrumbs, action button slots
        │   │   ├── search-bar/          # Debounced search bar with clear button
        │   │   ├── filter-bar/          # Toolbar container for search, filters, and reset
        │   │   ├── pagination/          # Paginated controls, page size selector, range indicator
        │   │   ├── data-table/          # Dynamic table, sorting, pagination, skeleton, empty state
        │   │   ├── modal/               # Accessible dialog with backdrop and escape dismiss
        │   │   ├── drawer/              # Slide-out side panel for detailed entity inspection
        │   │   ├── confirm-dialog/      # Confirmation dialog for dangerous/irreversible actions
        │   │   ├── toast/               # Floating notification toasts container
        │   │   ├── skeleton/            # Shimmer loading skeleton placeholders
        │   │   ├── empty-state/         # Empty list illustration and call to action
        │   │   └── tabs/                # Accessible tab navigation with active state indicator
        │   ├── cards/
        │   │   ├── stat-card/           # KPI stat metric card with trend badge and themed icon
        │   │   ├── quick-action-card/   # Action shortcut card with hover elevation
        │   │   ├── activity-card/       # Timeline stream of recent platform activities
        │   │   └── info-card/           # Key-value metadata card with copy-to-clipboard support
        │   └── layout/
        │       ├── app-shell/           # Master AppShell coordinating Sidebar and TopNav modes
        │       ├── sidebar/             # Animated collapsible sidebar (expanded 260px / collapsed 72px)
        │       ├── top-navbar/          # Hamburger, brand, global search, theme toggle, profile menu
        │       └── user-profile-menu/   # Dropdown: user meta, theme selector, nav mode selector, logout
        │
        └── features/                    # FEATURE PAGES (STANDALONE & LAZY LOADED)
            ├── auth/
            │   ├── login/               # Modern SaaS login with ambient glow & validation
            │   ├── forgot-password/     # Password reset request screen
            │   └── reset-password/      # Token entry & password update screen
            ├── dashboard/               # Overview stats (live backend counts), chart, actions, activity
            ├── users/
            │   ├── user-list/           # Search, filter by status, pagination, status change modal
            │   ├── user-create/         # 4-step wizard (Basic info, Account, Roles, Review)
            │   └── user-detail/         # Profile banner, Overview, Roles assign/revoke, Sessions
            ├── roles/
            │   ├── role-list/           # Role search, status filter, create role modal
            │   └── role-detail/         # Role info, real-time permission toggles
            ├── permissions/
            │   ├── permission-list/     # Permission search, resource filter, create modal
            │   └── permission-detail/   # Permission scope and metadata inspection
            ├── sessions/
            │   └── session-list/        # Active user device sessions with revoke confirmation
            ├── audit/
            │   └── audit-list/          # Timeline table and slide-out inspection drawer
            └── settings/                # Interactive workspace preferences & security specs
```

---

## 4. API Mapping Document (All 23 Backend Endpoints)

> **Backend Invariant**: All Identity Service endpoints are **100% HTTP POST-Only**. GET/PUT/DELETE return HTTP 405 Method Not Allowed. All responses are wrapped in `ApiResponse<T>`.

| Feature Area | Frontend Service Method | HTTP Method | Backend URL | Request Payload | Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth** | `AuthService.login()` | `POST` | `/api/v1/auth/login` | `LoginRequest` (`username`, `password`, `deviceId`) | `LoginResponse` (`accessToken`, `refreshToken`, `user`) |
| **Auth** | `AuthService.refreshToken()` | `POST` | `/api/v1/auth/refresh-token` | `RefreshTokenRequest` (`refreshToken`, `deviceId`) | `LoginResponse` |
| **Auth** | `AuthService.logout()` | `POST` | `/api/v1/auth/logout` | `LogoutRequest` (`refreshToken`, `allSessions`) | `Void` |
| **Auth** | `AuthService.validateToken()` | `POST` | `/api/v1/auth/validate-token` | `ValidateTokenRequest` (`token`) | `TokenValidationResponse` |
| **Auth** | `AuthService.forgotPassword()` | `POST` | `/api/v1/auth/forgot-password` | `ForgotPasswordRequest` (`usernameOrEmail`) | `Void` |
| **Auth** | `AuthService.resetPassword()` | `POST` | `/api/v1/auth/reset-password` | `ResetPasswordRequest` (`resetToken`, `newPassword`) | `Void` |
| **Users** | `UserService.searchUsers()` | `POST` | `/api/v1/users/search` | `UserSearchRequest` (`searchText`, `statusCode`, `page`, `size`) | `PageDto<UserResponse>` |
| **Users** | `UserService.getUserDetail()` | `POST` | `/api/v1/users/detail` | `UserDetailRequest` (`referenceId`, `username`, `email`) | `UserResponse` |
| **Users** | `UserService.createUser()` | `POST` | `/api/v1/users/create` | `CreateUserRequest` (`username`, `email`, `password`, `emailVerified`) | `UserResponse` |
| **Users** | `UserService.updateUserStatus()`| `POST` | `/api/v1/users/update-status`| `UpdateUserStatusRequest` (`referenceId`, `statusCode`, `expectedVersion`) | `UserResponse` |
| **Users** | `UserService.getUserRoles()` | `POST` | `/api/v1/users/roles` | `GetUserRolesRequest` (`userReferenceId`) | `List<RoleResponse>` |
| **Users** | `UserService.assignRole()` | `POST` | `/api/v1/users/assign-role` | `AssignUserRoleRequest` (`userReferenceId`, `roleCode`) | `Void` |
| **Users** | `UserService.revokeRole()` | `POST` | `/api/v1/users/revoke-role` | `RevokeUserRoleRequest` (`userReferenceId`, `roleCode`) | `Void` |
| **Roles** | `RoleService.searchRoles()` | `POST` | `/api/v1/roles/search` | `RoleSearchRequest` (`searchText`, `statusCode`, `page`, `size`) | `PageDto<RoleResponse>` |
| **Roles** | `RoleService.getRoleDetail()` | `POST` | `/api/v1/roles/detail` | `RoleDetailRequest` (`roleCode`, `referenceId`) | `RoleResponse` (`permissions`) |
| **Roles** | `RoleService.createRole()` | `POST` | `/api/v1/roles/create` | `CreateRoleRequest` (`roleCode`, `roleName`, `description`) | `RoleResponse` |
| **Roles** | `RoleService.assignPermission()`| `POST` | `/api/v1/roles/assign-permission` | `AssignRolePermissionRequest` (`roleCode`, `permissionCode`) | `Void` |
| **Roles** | `RoleService.revokePermission()`| `POST` | `/api/v1/roles/revoke-permission` | `RevokeRolePermissionRequest` (`roleCode`, `permissionCode`) | `Void` |
| **Permissions** | `PermissionService.searchPermissions()` | `POST` | `/api/v1/permissions/search` | `PermissionSearchRequest` (`resourceCode`, `searchText`, `page`, `size`) | `PageDto<PermissionResponse>` |
| **Permissions** | `PermissionService.getPermissionDetail()`| `POST` | `/api/v1/permissions/detail` | `PermissionDetailRequest` (`permissionCode`, `referenceId`) | `PermissionResponse` |
| **Permissions** | `PermissionService.createPermission()` | `POST` | `/api/v1/permissions/create` | `CreatePermissionRequest` (`permissionCode`, `permissionName`, `resourceCode`, `operationCode`) | `PermissionResponse` |
| **Sessions** | `SessionService.searchSessions()` | `POST` | `/api/v1/sessions/search` | `SessionSearchRequest` (`userReferenceId`, `page`, `size`) | `PageDto<SessionResponse>` |
| **Sessions** | `SessionService.revokeSession()` | `POST` | `/api/v1/sessions/revoke` | `RevokeSessionRequest` (`sessionReferenceId`, `userReferenceId`) | `Void` |

### Required Backend APIs (Rule 40 Compliance)
1. **Audit Logs REST API**:
   - Status: Backend has internal `AuditService` and `iam_auth_audit` table, but no REST Controller.
   - Recommended Backend Endpoint: `POST /api/v1/audit/search` accepting `{ page, size, userReferenceId, action }` returning `ApiResponse<PageDto<AuditLog>>`.
   - Current Frontend Behavior: Graceful client fallback with structured mock telemetry.
2. **Aggregated Dashboard Metrics**:
   - Status: Backend does not have an aggregated summary endpoint.
   - Recommended Backend Endpoint: `POST /api/v1/dashboard/stats`.
   - Current Frontend Behavior: Concurrently issues count searches (`size: 1`) via `forkJoin` against `/api/v1/users/search`, `/api/v1/roles/search`, `/api/v1/permissions/search`, and `/api/v1/sessions/search`.

---

## 5. Route Inventory

| Route | Guard | Component | Description |
| :--- | :--- | :--- | :--- |
| `/login` | `guestGuard` | `LoginComponent` | Premium SaaS login with subtle ambient glow |
| `/forgot-password` | `guestGuard` | `ForgotPasswordComponent` | Password reset dispatch screen |
| `/reset-password` | `guestGuard` | `ResetPasswordComponent` | Reset token verification & password update |
| `/dashboard` | `authGuard` | `DashboardComponent` | Overview KPIs, live counts, chart, activity |
| `/users` | `authGuard` | `UserListComponent` | Searchable table with status filters & modal |
| `/users/create` | `authGuard` | `UserCreateComponent` | 4-step wizard with validation & role assignment |
| `/users/:id` | `authGuard` | `UserDetailComponent` | Metadata, roles, effective perms, sessions |
| `/roles` | `authGuard` | `RoleListComponent` | Searchable role list & create role modal |
| `/roles/:id` | `authGuard` | `RoleDetailComponent` | Role specs & real-time permission toggles |
| `/permissions` | `authGuard` | `PermissionListComponent` | System permissions with resource code filters |
| `/permissions/:id`| `authGuard` | `PermissionDetailComponent`| Permission operation details |
| `/sessions` | `authGuard` | `SessionListComponent` | Active device logins with revoke action |
| `/audit-logs` | `authGuard` | `AuditListComponent` | Security timeline with slide-out drawer |
| `/settings` | `authGuard` | `SettingsComponent` | Navigation preferences, theme picker, security |

---

## 6. Authentication & Refresh Token Rotation

1. **Access Token**: Stored in `localStorage` under `ecom_access_token`. Added as `Authorization: Bearer <token>` to outgoing HTTP requests via `authInterceptor`.
2. **Refresh Token**: Stored under `ecom_refresh_token`. Valid for 7 days on the backend, hashed with SHA-256 for storage, and strictly single-use.
3. **401 Handling & Replay Mutex**:
   - When an API returns HTTP 401, `authInterceptor` intercepts the response.
   - A mutex (`isRefreshing`) ensures only one refresh request is dispatched to `POST /api/v1/auth/refresh-token`.
   - Incoming concurrent requests wait on `refreshTokenSubject`.
   - On successful refresh, new tokens are saved and all waiting requests are replayed.
   - If the refresh token is expired or revoked, the user's session is cleared and they are redirected to `/login`.

---

## 7. Navigation Preference Architecture

The user can customize their navigation layout at any time via the User Profile Menu or Settings page:
- **`SIDEBAR` Mode** (Default Desktop): Collapsible left sidebar (`260px` expanded, `72px` icon-only collapsed with smooth CSS transitions).
- **`TOP_NAV` Mode**: Horizontal top navigation bar maximizing horizontal table and data-grid space.
- **Mobile Mode**: Responsive hamburger icon triggers an overlay drawer with backdrop blur on viewports `< 1024px`.
- Preferences are managed via `PreferenceService` (using Angular Signals) and persisted to `localStorage` under `ecom_user_preferences`.

---

## 8. Theme System (Light, Dark, System)

- **Light Mode**: High-contrast, clean slate aesthetic with subtle borders and crisp text (`--bg-canvas: #f8fafc`, `--bg-surface: #ffffff`).
- **Dark Mode**: Activated via `data-theme="dark"` attribute on `<html>`. Deep dark midnight palette (`--bg-canvas: #090d16`, `--bg-surface: #111827`, `--border-default: #2d3748`).
- **System Mode**: Listens to OS `prefers-color-scheme` media query changes dynamically.

---

## 9. Testing & Verification

Run the full automated test suite:

```bash
npm test -- --watch=false
```

**Results**:
- **Test Suites**: 7 passed (7)
- **Tests**: 22 passed (22)
- **Execution Time**: ~2.8s
- **Production Build**: Verified with `npm run build` — 0 errors, 0 warnings.
