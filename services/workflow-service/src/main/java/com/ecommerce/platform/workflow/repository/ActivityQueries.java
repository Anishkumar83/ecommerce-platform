package com.ecommerce.platform.workflow.repository;

/** What this service tells about, in the columns that ActivityReader expects. */
public final class ActivityQueries {

    public static final String ALL = """
            SELECT LPAD(a.id::text, 12, '0') AS key, a.created_at AS happened_at, 'ONBOARDING' AS kind,
                   CASE WHEN a.event_code = 'STATE_TRANSITION' THEN a.action_code ELSE a.event_code END AS event, 'ORGANIZATION' AS by_code, a.performed_by AS actor,
                   NULL::text AS actor_name, NULL::text AS actor_ref, i.business_reference_id AS organization_ref,
                   (SELECT d.data_json ->> 'partnerName' FROM workflow.workflow_instance_data d
                    WHERE d.workflow_instance_id = i.id AND d.data_json ->> 'partnerName' IS NOT NULL ORDER BY d.id LIMIT 1) AS organization_name,
                   i.reference_id AS subject_ref, i.workflow_code AS subject_name, a.to_state AS detail
            FROM workflow.workflow_instance_audit a JOIN workflow.workflow_instance i ON i.id = a.workflow_instance_id
            WHERE a.performed_by <> 'SYSTEM' AND COALESCE(a.action_code, '') NOT IN ('*', 'AUTO', 'EXECUTE')""";

    private ActivityQueries() {
    }
}
