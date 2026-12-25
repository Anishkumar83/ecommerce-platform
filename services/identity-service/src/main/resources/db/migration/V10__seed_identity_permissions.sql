-- V10__seed_identity_permissions.sql
-- Seed baseline IAM functional permissions

INSERT INTO identity.iam_permission (reference_id, permission_code, permission_name, resource_code, operation_code, description, status_code, active_code, created_by)
VALUES
('PERM202609000000000000000001', 'USER_READ', 'Read User Information', 'USER', 'READ', 'Allows viewing user profiles and details', 'ACTIVE', 'ACTV', 0),
('PERM202609000000000000000002', 'USER_CREATE', 'Create Platform Users', 'USER', 'CREATE', 'Allows creating new user authentication accounts', 'ACTIVE', 'ACTV', 0),
('PERM202609000000000000000003', 'USER_UPDATE', 'Update User Accounts', 'USER', 'UPDATE', 'Allows modifying user account details and status', 'ACTIVE', 'ACTV', 0),
('PERM202609000000000000000004', 'ROLE_READ', 'Read Role Information', 'ROLE', 'READ', 'Allows viewing roles and assigned permissions', 'ACTIVE', 'ACTV', 0),
('PERM202609000000000000000005', 'ROLE_ASSIGN', 'Assign Roles to Users', 'ROLE', 'ASSIGN', 'Allows assigning authorization roles to accounts', 'ACTIVE', 'ACTV', 0),
('PERM202609000000000000000006', 'ROLE_REVOKE', 'Revoke Roles from Users', 'ROLE', 'REVOKE', 'Allows removing assigned roles from accounts', 'ACTIVE', 'ACTV', 0)
ON CONFLICT (permission_code) DO NOTHING;
