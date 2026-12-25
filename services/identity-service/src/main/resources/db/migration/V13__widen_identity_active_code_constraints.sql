-- V13__widen_identity_active_code_constraints.sql
-- Widen active_code CHECK constraints to accept 'INACTV' in addition to 'INAC',
-- aligning identity-service with party-service and workflow-service conventions.
-- 'INAC' stays valid: existing rows may hold it, so removing it would make this migration fail.

ALTER TABLE identity.iam_user DROP CONSTRAINT chk_iam_user_active;
ALTER TABLE identity.iam_user ADD CONSTRAINT chk_iam_user_active CHECK (active_code IN ('ACTV', 'INAC', 'INACTV'));

ALTER TABLE identity.iam_role DROP CONSTRAINT chk_iam_role_active;
ALTER TABLE identity.iam_role ADD CONSTRAINT chk_iam_role_active CHECK (active_code IN ('ACTV', 'INAC', 'INACTV'));

ALTER TABLE identity.iam_user_role DROP CONSTRAINT chk_iam_user_role_active;
ALTER TABLE identity.iam_user_role ADD CONSTRAINT chk_iam_user_role_active CHECK (active_code IN ('ACTV', 'INAC', 'INACTV'));
