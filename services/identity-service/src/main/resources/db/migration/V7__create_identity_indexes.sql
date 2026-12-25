-- V7__create_identity_indexes.sql
-- Production indexes for identity schema tables

-- iam_user
CREATE INDEX IF NOT EXISTS idx_iam_user_username ON identity.iam_user(username);
CREATE INDEX IF NOT EXISTS idx_iam_user_email ON identity.iam_user(email);
CREATE INDEX IF NOT EXISTS idx_iam_user_status_active ON identity.iam_user(status_code, active_code);

-- iam_user_role
CREATE INDEX IF NOT EXISTS idx_iam_user_role_user ON identity.iam_user_role(user_id);
CREATE INDEX IF NOT EXISTS idx_iam_user_role_role ON identity.iam_user_role(role_id);

-- iam_role_permission
CREATE INDEX IF NOT EXISTS idx_iam_role_permission_role ON identity.iam_role_permission(role_id);
CREATE INDEX IF NOT EXISTS idx_iam_role_permission_perm ON identity.iam_role_permission(permission_id);

-- iam_refresh_token
CREATE INDEX IF NOT EXISTS idx_iam_refresh_token_user ON identity.iam_refresh_token(user_id);
CREATE INDEX IF NOT EXISTS idx_iam_refresh_token_expires ON identity.iam_refresh_token(expires_at);
CREATE INDEX IF NOT EXISTS idx_iam_refresh_token_status ON identity.iam_refresh_token(status_code);
CREATE INDEX IF NOT EXISTS idx_iam_refresh_token_hash ON identity.iam_refresh_token(token_hash);

-- iam_login_attempt
CREATE INDEX IF NOT EXISTS idx_iam_login_attempt_user ON identity.iam_login_attempt(user_id);
CREATE INDEX IF NOT EXISTS idx_iam_login_attempt_username ON identity.iam_login_attempt(username);
CREATE INDEX IF NOT EXISTS idx_iam_login_attempt_time ON identity.iam_login_attempt(attempted_at);

-- iam_auth_audit
CREATE INDEX IF NOT EXISTS idx_iam_auth_audit_user ON identity.iam_auth_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_iam_auth_audit_event ON identity.iam_auth_audit(event_code);
CREATE INDEX IF NOT EXISTS idx_iam_auth_audit_correlation ON identity.iam_auth_audit(correlation_id);
CREATE INDEX IF NOT EXISTS idx_iam_auth_audit_created ON identity.iam_auth_audit(created_at);

-- iam_password_history
CREATE INDEX IF NOT EXISTS idx_iam_password_history_user ON identity.iam_password_history(user_id);
CREATE INDEX IF NOT EXISTS idx_iam_password_history_created ON identity.iam_password_history(created_at);

-- iam_password_reset
CREATE INDEX IF NOT EXISTS idx_iam_password_reset_user ON identity.iam_password_reset(user_id);
CREATE INDEX IF NOT EXISTS idx_iam_password_reset_expires ON identity.iam_password_reset(expires_at);
CREATE INDEX IF NOT EXISTS idx_iam_password_reset_status ON identity.iam_password_reset(status_code);
CREATE INDEX IF NOT EXISTS idx_iam_password_reset_hash ON identity.iam_password_reset(token_hash);

-- iam_user_session
CREATE INDEX IF NOT EXISTS idx_iam_user_session_user ON identity.iam_user_session(user_id);
CREATE INDEX IF NOT EXISTS idx_iam_user_session_status ON identity.iam_user_session(status_code);
CREATE INDEX IF NOT EXISTS idx_iam_user_session_expires ON identity.iam_user_session(expires_at);
