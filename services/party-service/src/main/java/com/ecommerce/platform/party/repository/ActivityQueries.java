package com.ecommerce.platform.party.repository;

/** What this service tells about, in the columns that ActivityReader expects. */
public final class ActivityQueries {

    public static final String ALL = """
            SELECT LPAD(a.id::text, 12, '0') AS key, a.created_at AS happened_at, 'ORGANIZATION' AS kind, a.event_type AS event,
                   CASE WHEN p.type_code = 'ENTITY' THEN 'ORGANIZATION' ELSE 'OTHER' END AS by_code, a.actor, NULL::text AS actor_name, NULL::text AS actor_ref,
                   p.reference_id AS organization_ref, p.display_name AS organization_name, p.reference_id AS subject_ref, p.display_name AS subject_name,
                   a.event_name AS detail
            FROM party_mgmt.party_audit a JOIN party_mgmt.party p ON p.id = a.party_id""";

    private ActivityQueries() {
    }
}
