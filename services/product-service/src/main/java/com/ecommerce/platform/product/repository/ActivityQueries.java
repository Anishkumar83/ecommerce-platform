package com.ecommerce.platform.product.repository;

/** What this service tells about, in the columns that ActivityReader expects. */
public final class ActivityQueries {

    public static final String ALL = """
            SELECT 'E' || LPAD(e.id::text, 12, '0') AS key, e.created_at AS happened_at, 'PRODUCT' AS kind, e.event_code AS event, 'ORGANIZATION' AS by_code,
                   e.created_by AS actor, NULL::text AS actor_name, NULL::text AS actor_ref, p.seller_party_reference_id AS organization_ref,
                   p.seller_name AS organization_name, p.reference_id AS subject_ref, p.name AS subject_name, e.detail
            FROM product.product_event e JOIN product.product p ON p.id = e.product_id
            UNION ALL
            SELECT 'S' || LPAD(m.id::text, 12, '0'), m.created_at, 'PRODUCT', 'STOCK_' || m.reason_code, 'ORGANIZATION', m.created_by, NULL, NULL,
                   p.seller_party_reference_id, p.seller_name, p.reference_id, p.name,
                   CONCAT_WS(', ', TO_CHAR(m.quantity_change, 'FMSG999999990') || COALESCE(' in ' || m.size_code, ''), m.note)
            FROM product.stock_movement m JOIN product.product p ON p.id = m.product_id
            WHERE m.source_reference IS NULL AND m.created_by <> 'SYSTEM'""";

    private ActivityQueries() {
    }
}
