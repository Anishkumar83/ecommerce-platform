-- V4__add_customer_address.sql
-- The address book of a customer. Orders keep their own copy, so changing an address never changes an order.

CREATE TABLE orders.customer_address (
    id                          BIGSERIAL PRIMARY KEY,
    reference_id                VARCHAR(100) NOT NULL UNIQUE,
    customer_user_reference_id  VARCHAR(100) NOT NULL,
    recipient_name              VARCHAR(150) NOT NULL,
    phone                       VARCHAR(40)  NOT NULL,
    address_line1               VARCHAR(200) NOT NULL,
    address_line2               VARCHAR(200),
    city                        VARCHAR(100) NOT NULL,
    state                       VARCHAR(100),
    postal_code                 VARCHAR(20)  NOT NULL,
    country_code                VARCHAR(3)   NOT NULL,
    preferred                   BOOLEAN      NOT NULL DEFAULT FALSE,
    version                     BIGINT       NOT NULL DEFAULT 0,
    created_at                  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                  VARCHAR(255) NOT NULL,
    updated_by                  VARCHAR(255) NOT NULL
);
CREATE INDEX idx_customer_address_customer ON orders.customer_address (customer_user_reference_id);
CREATE UNIQUE INDEX uq_customer_address_preferred ON orders.customer_address (customer_user_reference_id) WHERE preferred;

-- Everybody who has ordered starts with the address of their latest order.
INSERT INTO orders.customer_address (reference_id, customer_user_reference_id, recipient_name, phone, address_line1, address_line2, city, state,
                                     postal_code, country_code, preferred, created_by, updated_by)
SELECT 'ADR' || to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYYMMDDHH24MISS') || upper(substr(md5(customer_user_reference_id), 1, 8)),
       customer_user_reference_id, recipient_name, phone, address_line1, address_line2, city, state, postal_code, country_code, TRUE, 'SYSTEM', 'SYSTEM'
FROM (SELECT DISTINCT ON (customer_user_reference_id) * FROM orders.customer_order ORDER BY customer_user_reference_id, id DESC) latest;

COMMENT ON TABLE orders.customer_address IS 'Where a customer has things sent. At most one per customer is preferred, and checkout starts with it';
