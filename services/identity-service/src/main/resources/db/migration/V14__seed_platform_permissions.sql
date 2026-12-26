-- V14__seed_platform_permissions.sql
-- Party-service, workflow-service and product-service now check permissions on every endpoint.
-- These codes used to exist only in the development seeder, so a real installation had nothing to grant.
-- *_ALL marks staff: without it, a person only reaches records of the parties their login is linked to.

INSERT INTO identity.iam_permission (reference_id, permission_code, permission_name, resource_code, operation_code, description, status_code, active_code, created_by)
SELECT 'PERM2026120000' || LPAD(n::TEXT, 14, '0'), code, name, resource, operation, description, 'ACTIVE', 'ACTV', 0
FROM (VALUES
 (1,  'PARTY_ALL',             'Reach Every Party',             'PARTY',          'ALL',     'Staff access: work with every party, not only linked ones'),
 (2,  'PARTY_READ',            'View Party Profiles',           'PARTY',          'READ',    'Allows viewing individuals and business entities'),
 (3,  'PARTY_CREATE',          'Create Parties',                'PARTY',          'CREATE',  'Allows onboarding new parties'),
 (4,  'PARTY_UPDATE',          'Update Party Details',          'PARTY',          'UPDATE',  'Allows updating party profile data'),
 (5,  'PARTY_USER_READ',       'View Party Users',              'PARTY_USER',     'READ',    'Allows viewing user affiliations for a party'),
 (6,  'PARTY_USER_CREATE',     'Associate Party Users',         'PARTY_USER',     'CREATE',  'Allows linking IAM users to a party'),
 (7,  'PARTY_ROLE_READ',       'View Party Business Roles',     'PARTY_ROLE',     'READ',    'Allows viewing party business roles'),
 (8,  'PARTY_ROLE_ASSIGN',     'Assign Party Business Role',    'PARTY_ROLE',     'ASSIGN',  'Allows granting roles to a party'),
 (9,  'PARTY_RELATION_READ',   'View Party Relationships',      'PARTY_RELATION', 'READ',    'Allows viewing relationship linkages'),
 (10, 'PARTY_RELATION_CREATE', 'Establish Party Relations',     'PARTY_RELATION', 'CREATE',  'Allows establishing inter-party links'),
 (11, 'PARTY_RELATION_UPDATE', 'Modify Party Relations',        'PARTY_RELATION', 'UPDATE',  'Allows modifying relationship status'),
 (12, 'NETWORK_READ',          'View Party Network Graph',      'NETWORK',        'READ',    'Allows querying visual relationship graph'),
 (13, 'NETWORK_MANAGE',        'Manage Party Network Topology', 'NETWORK',        'MANAGE',  'Allows administering party network'),
 (14, 'WORKFLOW_READ',         'View Workflows',                'WORKFLOW',       'READ',    'Allows viewing workflow designs and status'),
 (15, 'WORKFLOW_WRITE',        'Design Workflows',              'WORKFLOW',       'WRITE',   'Allows creating, modifying and publishing workflows'),
 (16, 'WORKFLOW_EXECUTE',      'Run Workflows',                 'WORKFLOW',       'EXECUTE', 'Allows starting runs and completing, retrying or cancelling their steps'),
 (17, 'PRODUCT_ALL',           'Reach Every Product',           'PRODUCT',        'ALL',     'Staff access: work with the products of every seller'),
 (18, 'PRODUCT_READ',          'View Products',                 'PRODUCT',        'READ',    'Allows browsing catalog items'),
 (19, 'PRODUCT_WRITE',         'Manage Products',               'PRODUCT',        'WRITE',   'Allows modifying product listings'),
 (20, 'ORDER_READ',            'View Orders',                   'ORDER',          'READ',    'Allows viewing transaction orders'),
 (21, 'ORDER_WRITE',           'Manage Orders',                 'ORDER',          'WRITE',   'Allows processing and dispatching orders'),
 (22, 'CAMPAIGN_READ',         'View Campaigns',                'CAMPAIGN',       'READ',    'Allows viewing active promotions')
) AS p(n, code, name, resource, operation, description)
ON CONFLICT (permission_code) DO NOTHING;

INSERT INTO identity.iam_role_permission (reference_id, role_id, permission_id, active_code, created_by)
SELECT 'RP202612' || LPAD(r.id::TEXT, 8, '0') || LPAD(p.id::TEXT, 8, '0'), r.id, p.id, 'ACTV', 0
FROM identity.iam_role r
JOIN identity.iam_permission p ON
     r.role_code = 'PLATFORM_ADMIN'
  OR (r.role_code = 'PLATFORM_OPERATOR' AND p.permission_code IN (
        'PARTY_ALL', 'PARTY_READ', 'PARTY_CREATE', 'PARTY_UPDATE', 'PARTY_USER_READ', 'PARTY_USER_CREATE', 'PARTY_ROLE_READ',
        'PARTY_ROLE_ASSIGN', 'PARTY_RELATION_READ', 'PARTY_RELATION_CREATE', 'PARTY_RELATION_UPDATE', 'NETWORK_READ',
        'WORKFLOW_READ', 'WORKFLOW_EXECUTE', 'PRODUCT_ALL', 'PRODUCT_READ', 'PRODUCT_WRITE', 'ORDER_READ', 'ORDER_WRITE', 'CAMPAIGN_READ'))
  OR (r.role_code = 'SUPPORT' AND p.permission_code IN (
        'PARTY_ALL', 'PARTY_READ', 'PARTY_USER_READ', 'PARTY_ROLE_READ', 'PARTY_RELATION_READ', 'NETWORK_READ',
        'WORKFLOW_READ', 'PRODUCT_ALL', 'PRODUCT_READ', 'ORDER_READ', 'CAMPAIGN_READ'))
ON CONFLICT (role_id, permission_id) DO NOTHING;
