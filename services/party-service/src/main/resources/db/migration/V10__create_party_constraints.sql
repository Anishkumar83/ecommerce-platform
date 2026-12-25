-- V10__create_party_constraints.sql
-- Add business integrity constraints for relationships and entities

ALTER TABLE party_mgmt.party_relation
    ADD CONSTRAINT chk_party_rel_not_self
    CHECK (NOT (from_party_id = to_party_id AND from_role_code = to_role_code));
