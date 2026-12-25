-- V9__seed_identity_roles.sql
-- Seed baseline IAM authorization roles

INSERT INTO identity.iam_role (reference_id, role_code, role_name, description, status_code, active_code, created_by)
VALUES
('ROLE202609000000000000000001', 'PLATFORM_ADMIN', 'Platform Administrator', 'Full administrative authority across the entire platform ecosystem', 'ACTIVE', 'ACTV', 0),
('ROLE202609000000000000000002', 'PLATFORM_OPERATOR', 'Platform Operator', 'Operational maintenance, monitoring, and service management authority', 'ACTIVE', 'ACTV', 0),
('ROLE202609000000000000000003', 'SUPPORT', 'Platform Customer Support', 'Read and triage authority for customer issue resolution', 'ACTIVE', 'ACTV', 0)
ON CONFLICT (role_code) DO NOTHING;
