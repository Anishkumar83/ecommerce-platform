package com.ecommerce.platform.identity.repository;

/** What this service tells about, in the columns that ActivityReader expects. */
public final class ActivityQueries {

    public static final String ALL = """
            SELECT LPAD(a.id::text, 12, '0') AS key, a.created_at AS happened_at,
                   CASE WHEN a.event_code IN ('LOGIN_SUCCESS', 'LOGOUT', 'LOGOUT_ALL_SESSIONS', 'SESSION_REVOKED') THEN 'SIGN_IN' ELSE 'ACCOUNT' END AS kind, a.event_code AS event,
                   CASE WHEN a.actor <> u.username THEN 'STAFF'
                        WHEN EXISTS (SELECT 1 FROM identity.iam_user_role ur JOIN identity.iam_role r ON r.id = ur.role_id
                                     WHERE ur.user_id = u.id AND r.role_code = 'CUSTOMER') THEN 'CUSTOMER'
                        WHEN EXISTS (SELECT 1 FROM identity.iam_user_role ur JOIN identity.iam_role r ON r.id = ur.role_id
                                     WHERE ur.user_id = u.id AND r.role_code ~ '^(PARTNER|SELLER|CREATOR|INFLUENCER)_') THEN 'ORGANIZATION'
                        ELSE 'STAFF' END AS by_code,
                   COALESCE(a.actor, u.username) AS actor, NULL::text AS actor_name,
                   CASE WHEN a.actor IS NULL OR a.actor = u.username THEN u.reference_id END AS actor_ref, NULL::text AS organization_ref,
                   NULL::text AS organization_name, u.reference_id AS subject_ref, u.username AS subject_name, a.metadata_json ->> 'message' AS detail
            FROM identity.iam_auth_audit a JOIN identity.iam_user u ON u.id = a.user_id
            WHERE a.event_code <> 'REFRESH_TOKEN'""";

    private ActivityQueries() {
    }
}
