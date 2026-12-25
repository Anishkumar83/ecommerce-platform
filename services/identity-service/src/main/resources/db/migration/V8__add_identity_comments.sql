-- V8__add_identity_comments.sql
-- Table and column documentation comments for identity schema

-- iam_user
COMMENT ON TABLE identity.iam_user IS 'Stores authentication accounts used by platform users.';
COMMENT ON COLUMN identity.iam_user.id IS 'Internal surrogate primary key generated as BIGSERIAL.';
COMMENT ON COLUMN identity.iam_user.reference_id IS 'Public non-sequential identifier exposed outside the Identity Service.';
COMMENT ON COLUMN identity.iam_user.username IS 'Unique credential username used during login authentication.';
COMMENT ON COLUMN identity.iam_user.email IS 'Unique verified or unverified email address for communication and identity.';
COMMENT ON COLUMN identity.iam_user.password_hash IS 'One-way password hash (BCrypt). Plaintext passwords must never be persisted.';
COMMENT ON COLUMN identity.iam_user.status_code IS 'Account lifecycle status: NEW, ACTIVE, LOCKED, SUSPENDED, DISABLED, DELETED.';
COMMENT ON COLUMN identity.iam_user.active_code IS 'Record operational activation state: ACTV or INAC.';
COMMENT ON COLUMN identity.iam_user.email_verified IS 'Boolean indicator whether email ownership has been verified.';
COMMENT ON COLUMN identity.iam_user.failed_login_count IS 'Count of consecutive failed authentication attempts before locking.';
COMMENT ON COLUMN identity.iam_user.locked_until IS 'Timestamp until which login authentication is temporarily barred.';
COMMENT ON COLUMN identity.iam_user.version IS 'Optimistic locking version number.';

-- iam_role
COMMENT ON TABLE identity.iam_role IS 'Authorization roles defining groupings of functional IAM permissions.';
COMMENT ON COLUMN identity.iam_role.reference_id IS 'Public non-sequential role identifier exposed outside the service.';
COMMENT ON COLUMN identity.iam_role.role_code IS 'Unique functional code for the role, e.g. PLATFORM_ADMIN, PLATFORM_OPERATOR, SUPPORT.';

-- iam_user_role
COMMENT ON TABLE identity.iam_user_role IS 'Association table mapping platform IAM roles to authentication users.';
COMMENT ON COLUMN identity.iam_user_role.reference_id IS 'Public non-sequential identifier for the user-role mapping entry.';

-- iam_permission
COMMENT ON TABLE identity.iam_permission IS 'Granular security operations and access rights assigned to roles.';
COMMENT ON COLUMN identity.iam_permission.permission_code IS 'Unique permission identifier, e.g. USER_CREATE, USER_READ, ROLE_ASSIGN.';

-- iam_role_permission
COMMENT ON TABLE identity.iam_role_permission IS 'Association table linking granular IAM permissions to authorization roles.';

-- iam_refresh_token
COMMENT ON TABLE identity.iam_refresh_token IS 'Hashed persistent refresh tokens enabling long-term user session renewal.';
COMMENT ON COLUMN identity.iam_refresh_token.token_hash IS 'Cryptographic one-way SHA-256 hash of the issued refresh token.';

-- iam_login_attempt
COMMENT ON TABLE identity.iam_login_attempt IS 'Audit trail recording all authentication attempts and security telemetry.';

-- iam_auth_audit
COMMENT ON TABLE identity.iam_auth_audit IS 'Audit log of security-sensitive events including privilege changes and session revivals.';
COMMENT ON COLUMN identity.iam_auth_audit.correlation_id IS 'Distributed tracing correlation identifier propagated from API callers.';

-- iam_password_history
COMMENT ON TABLE identity.iam_password_history IS 'Archive of historic password hashes to enforce non-reuse password policies.';

-- iam_password_reset
COMMENT ON TABLE identity.iam_password_reset IS 'One-time hashed tokens used to verify and authorize password reset workflows.';
COMMENT ON COLUMN identity.iam_password_reset.token_hash IS 'Cryptographic SHA-256 hash of the secure reset token.';

-- iam_user_session
COMMENT ON TABLE identity.iam_user_session IS 'Active user session records tracking client device, IP, and activity state.';
