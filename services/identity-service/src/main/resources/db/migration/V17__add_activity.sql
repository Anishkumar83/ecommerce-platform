-- V17__add_activity.sql
-- The activity page: who did something to an account, and the permission to read what everybody did.

ALTER TABLE identity.iam_auth_audit ADD COLUMN actor VARCHAR(255);
COMMENT ON COLUMN identity.iam_auth_audit.actor IS 'Login that did it. Null when it was the user of the account, and for entries from before this column';

INSERT INTO identity.iam_permission (reference_id, permission_code, permission_name, resource_code, operation_code, description, status_code, active_code, created_by)
VALUES ('PERM202612000000000000000025', 'ACTIVITY_READ', 'See All Activity', 'ACTIVITY', 'READ', 'See what customers and organizations did, across the platform', 'ACTIVE', 'ACTV', 0)
ON CONFLICT (permission_code) DO NOTHING;

INSERT INTO identity.iam_role_permission (reference_id, role_id, permission_id, active_code, created_by)
SELECT 'RP202612' || LPAD(r.id::TEXT, 8, '0') || LPAD(p.id::TEXT, 8, '0'), r.id, p.id, 'ACTV', 0
FROM identity.iam_role r JOIN identity.iam_permission p ON p.permission_code = 'ACTIVITY_READ'
WHERE r.role_code = 'PLATFORM_ADMIN'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- New accounts were never written to the history: the entry was refused because the account was not committed yet.
-- Customers create their account themselves, so for them it is known who did it and when.
INSERT INTO identity.iam_auth_audit (reference_id, user_id, event_code, result_code, source, metadata_json, created_at)
SELECT 'AUTHNEW' || LPAD(u.id::TEXT, 12, '0'), u.id, 'CREATE_USER', 'SUCCESS', 'V17', '{"message": "Added later from the date of the account"}'::jsonb, u.created_at
FROM identity.iam_user u
WHERE EXISTS (SELECT 1 FROM identity.iam_user_role ur JOIN identity.iam_role r ON r.id = ur.role_id WHERE ur.user_id = u.id AND r.role_code = 'CUSTOMER')
  AND NOT EXISTS (SELECT 1 FROM identity.iam_auth_audit a WHERE a.user_id = u.id AND a.event_code = 'CREATE_USER');
