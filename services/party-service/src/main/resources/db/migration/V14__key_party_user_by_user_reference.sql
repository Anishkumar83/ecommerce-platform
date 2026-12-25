-- V14__key_party_user_by_user_reference.sql
-- identity-service never exposes its numeric user id, so user_id was being stored as 0 and
-- different users collided on uq_party_user_assoc. The user reference ID is the real key.

ALTER TABLE party_mgmt.party_user DROP CONSTRAINT uq_party_user_assoc;
ALTER TABLE party_mgmt.party_user ALTER COLUMN user_id DROP NOT NULL;
UPDATE party_mgmt.party_user SET user_id = NULL WHERE user_id = 0;

-- Collapse repeated links for the same party, user and relation: keep the active, then oldest, row.
DELETE FROM party_mgmt.party_user WHERE id IN (
    SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY party_id, user_reference_id, relation_code
            ORDER BY CASE WHEN active_code = 'ACTV' THEN 0 ELSE 1 END, id) AS rn
        FROM party_mgmt.party_user) ranked
    WHERE rn > 1);

ALTER TABLE party_mgmt.party_user ADD CONSTRAINT uq_party_user_assoc
    UNIQUE (party_id, user_reference_id, relation_code);
COMMENT ON COLUMN party_mgmt.party_user.user_id IS
    'Legacy numeric identity user id; NULL when unknown. Use user_reference_id.';
