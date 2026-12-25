-- V12__seed_admin_user.sql
-- Seed default platform administrator account

INSERT INTO identity.iam_user (
    reference_id,
    username,
    email,
    password_hash,
    status_code,
    active_code,
    email_verified,
    failed_login_count,
    version,
    created_by
)
VALUES (
    'USR202609000000000000000001',
    'admin',
    'admin@ecommerce.platform',
    '$2a$12$y3L8VE.yrjLQOqpg5.MRduhPlpuGdqgIvx7BDX6CVyKq2pSlyMFAa',
    'ACTIVE',
    'ACTV',
    TRUE,
    0,
    0,
    0
)
ON CONFLICT (username) DO NOTHING;

-- Map admin user to PLATFORM_ADMIN role
INSERT INTO identity.iam_user_role (
    reference_id,
    user_id,
    role_id,
    active_code,
    version,
    created_by
)
SELECT
    'UR202609000000000000000001',
    u.id,
    r.id,
    'ACTV',
    0,
    0
FROM identity.iam_user u
CROSS JOIN identity.iam_role r
WHERE u.username = 'admin'
  AND r.role_code = 'PLATFORM_ADMIN'
ON CONFLICT (user_id, role_id) DO NOTHING;
