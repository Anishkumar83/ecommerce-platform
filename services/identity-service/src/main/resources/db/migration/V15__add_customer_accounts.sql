-- V15__add_customer_accounts.sql
-- Shoppers create their own accounts, so the CUSTOMER role has to exist everywhere, not only in the development seeder.
-- ORDER_PLACE lets somebody buy and see their own orders. ORDER_ALL marks staff who may see the orders of every seller.

INSERT INTO identity.iam_role (reference_id, role_code, role_name, description, status_code, active_code, created_by)
VALUES ('ROLE202612000000000000000015', 'CUSTOMER', 'Customer Account', 'Shops in the storefront. No access to the back office', 'ACTIVE', 'ACTV', 0)
ON CONFLICT (role_code) DO NOTHING;

INSERT INTO identity.iam_permission (reference_id, permission_code, permission_name, resource_code, operation_code, description, status_code, active_code, created_by)
VALUES
 ('PERM202612000000000000000023', 'ORDER_ALL',   'Reach Every Order', 'ORDER', 'ALL',   'Staff access: work with the orders of every seller', 'ACTIVE', 'ACTV', 0),
 ('PERM202612000000000000000024', 'ORDER_PLACE', 'Place Orders',      'ORDER', 'PLACE', 'Buy in the shop, and see and cancel your own orders', 'ACTIVE', 'ACTV', 0)
ON CONFLICT (permission_code) DO NOTHING;

INSERT INTO identity.iam_role_permission (reference_id, role_id, permission_id, active_code, created_by)
SELECT 'RP202612' || LPAD(r.id::TEXT, 8, '0') || LPAD(p.id::TEXT, 8, '0'), r.id, p.id, 'ACTV', 0
FROM identity.iam_role r
JOIN identity.iam_permission p ON
     (r.role_code IN ('PLATFORM_ADMIN', 'PLATFORM_OPERATOR', 'SUPPORT') AND p.permission_code = 'ORDER_ALL')
  OR (r.role_code = 'CUSTOMER' AND p.permission_code = 'ORDER_PLACE')
ON CONFLICT (role_id, permission_id) DO NOTHING;
