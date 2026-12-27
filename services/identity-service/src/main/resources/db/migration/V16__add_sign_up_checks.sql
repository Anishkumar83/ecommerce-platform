-- V16__add_sign_up_checks.sql
-- A shop account is only created once the email address has been confirmed, and attempts are limited.

CREATE TABLE identity.iam_sign_up (
    id             BIGSERIAL PRIMARY KEY,
    email          VARCHAR(255) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    code_hash      VARCHAR(64)  NOT NULL,
    tries          INTEGER      NOT NULL DEFAULT 0,
    expires_at     TIMESTAMPTZ  NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_iam_sign_up_expires ON identity.iam_sign_up (expires_at);

CREATE TABLE identity.iam_attempt (
    attempt_key   VARCHAR(64) PRIMARY KEY,
    window_start  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    attempts      INTEGER     NOT NULL DEFAULT 1
);
CREATE INDEX idx_iam_attempt_window ON identity.iam_attempt (window_start);

COMMENT ON TABLE identity.iam_sign_up IS 'Sign-ups waiting for the code from the email. One per address; the row goes when the account is created';
COMMENT ON COLUMN identity.iam_sign_up.tries IS 'Codes entered so far. After five, a new code is needed';
COMMENT ON TABLE identity.iam_attempt IS 'How often something was tried in the current time window. Shared by all instances of the service';
COMMENT ON COLUMN identity.iam_attempt.attempt_key IS 'Hash of the action and of who tried it, so the table holds no addresses';
