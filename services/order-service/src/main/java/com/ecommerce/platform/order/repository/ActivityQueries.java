package com.ecommerce.platform.order.repository;

/** What this service tells about, in the columns that ActivityReader expects. */
public final class ActivityQueries {

    public static final String ALL = """
            SELECT 'E' || LPAD(e.id::text, 12, '0') AS key, e.created_at AS happened_at, 'ORDER' AS kind,
                   CASE WHEN o.exchange AND e.status_code = 'PLACED' THEN 'REPLACED' ELSE e.status_code END AS event,
                   CASE WHEN e.created_by = o.customer_login THEN 'CUSTOMER' ELSE 'ORGANIZATION' END AS by_code, e.created_by AS actor,
                   CASE WHEN e.created_by = o.customer_login THEN o.recipient_name END AS actor_name,
                   CASE WHEN e.created_by = o.customer_login THEN o.customer_user_reference_id END AS actor_ref,
                   o.seller_party_reference_id AS organization_ref, o.seller_name AS organization_name, o.reference_id AS subject_ref,
                   (SELECT MIN(l.product_name) || CASE WHEN COUNT(*) > 1 THEN ' and ' || COUNT(*) - 1 || ' more' ELSE '' END
                    FROM orders.order_line l WHERE l.order_id = o.id) AS subject_name,
                   CASE WHEN o.exchange THEN e.note ELSE CONCAT_WS(', ', o.total_amount || ' ' || o.currency_code, e.note) END AS detail
            FROM orders.order_event e JOIN orders.customer_order o ON o.id = e.order_id
            UNION ALL
            SELECT 'R' || LPAD(e.id::text, 12, '0'), e.created_at, 'RETURN', r.kind_code || '_' || e.status_code,
                   CASE WHEN e.created_by = o.customer_login THEN 'CUSTOMER' ELSE 'ORGANIZATION' END, e.created_by,
                   CASE WHEN e.created_by = o.customer_login THEN o.recipient_name END,
                   CASE WHEN e.created_by = o.customer_login THEN o.customer_user_reference_id END,
                   o.seller_party_reference_id, o.seller_name, r.reference_id,
                   (SELECT MIN(l.product_name) || CASE WHEN COUNT(*) > 1 THEN ' and ' || COUNT(*) - 1 || ' more' ELSE '' END
                    FROM orders.return_line rl JOIN orders.order_line l ON l.id = rl.order_line_id WHERE rl.return_id = r.id),
                   e.note
            FROM orders.return_event e JOIN orders.return_request r ON r.id = e.return_id JOIN orders.customer_order o ON o.id = r.order_id""";

    private ActivityQueries() {
    }
}
