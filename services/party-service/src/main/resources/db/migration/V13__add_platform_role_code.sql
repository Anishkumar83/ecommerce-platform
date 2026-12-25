-- V13__add_platform_role_code.sql
-- Allow PLATFORM as a valid business role in party_mgmt.party_role

ALTER TABLE party_mgmt.party_role
    DROP CONSTRAINT IF EXISTS chk_party_role_code;

ALTER TABLE party_mgmt.party_role
    ADD CONSTRAINT chk_party_role_code
    CHECK (role_code IN ('PLATFORM', 'CUSTOMER', 'PARTNER', 'CREATOR', 'INFLUENCER', 'SELLER'));
