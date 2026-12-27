-- V5__add_product_event.sql
-- Who changed a product, and how. Stock changes stay in stock_movement.

CREATE TABLE product.product_event (
    id          BIGSERIAL PRIMARY KEY,
    product_id  BIGINT       NOT NULL REFERENCES product.product (id),
    event_code  VARCHAR(30)  NOT NULL,
    detail      VARCHAR(500),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(100) NOT NULL
);
CREATE INDEX idx_product_event_product ON product.product_event (product_id, id DESC);
CREATE INDEX idx_product_event_created ON product.product_event (created_at DESC);
COMMENT ON TABLE product.product_event IS 'Append-only history of changes to products';

-- The only thing known about older products is who added them. Demo products were added by nobody.
INSERT INTO product.product_event (product_id, event_code, created_at, created_by)
SELECT id, 'CREATED', created_at, created_by FROM product.product WHERE created_by <> 'SYSTEM';
