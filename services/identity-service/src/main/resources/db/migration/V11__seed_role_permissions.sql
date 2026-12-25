-- V11__seed_role_permissions.sql
-- Assign baseline permissions to default IAM roles

INSERT INTO identity.iam_role_permission (reference_id, role_id, permission_id, active_code, created_by)
SELECT
    'RP2026090000000000000000' || LPAD(ROW_NUMBER() OVER ()::TEXT, 2, '0'),
    r.id,
    p.id,
    'ACTV',
    0
FROM identity.iam_role r
CROSS JOIN identity.iam_permission p
WHERE r.role_code = 'PLATFORM_ADMIN'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO identity.iam_role_permission (reference_id, role_id, permission_id, active_code, created_by)
SELECT
    'RP2026090000000000000000' || LPAD((10 + ROW_NUMBER() OVER ())::TEXT, 2, '0'),
    r.id,
    p.id,
    'ACTV',
    0
FROM identity.iam_role r
JOIN identity.iam_permission p ON p.permission_code IN ('USER_READ', 'ROLE_READ')
WHERE r.role_code IN ('PLATFORM_OPERATOR', 'SUPPORT')
ON CONFLICT (role_id, permission_id) DO NOTHING;
