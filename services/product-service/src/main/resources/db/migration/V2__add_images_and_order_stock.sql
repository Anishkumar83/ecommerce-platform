-- V2__add_images_and_order_stock.sql
-- Pictures of products, and stock changes that belong to an order placed in the shop.

CREATE TABLE product.product_image (
    id            BIGSERIAL PRIMARY KEY,
    reference_id  VARCHAR(100) NOT NULL UNIQUE,
    product_id    BIGINT       NOT NULL REFERENCES product.product (id),
    position      INTEGER      NOT NULL,
    content_type  VARCHAR(50)  NOT NULL,
    data          BYTEA        NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_product_image_type CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp'))
);
CREATE INDEX idx_product_image_product ON product.product_image (product_id, position);

COMMENT ON TABLE product.product_image IS 'Pictures of a product. An image never changes: replacing one means a new row';
COMMENT ON COLUMN product.product_image.position IS 'Lowest is the main image';

ALTER TABLE product.stock_movement ADD COLUMN source_reference VARCHAR(100);
CREATE INDEX idx_stock_movement_source ON product.stock_movement (source_reference, product_id) WHERE source_reference IS NOT NULL;
ALTER TABLE product.stock_movement DROP CONSTRAINT chk_stock_movement_reason;
ALTER TABLE product.stock_movement ADD CONSTRAINT chk_stock_movement_reason
    CHECK (reason_code IN ('RECEIVED', 'SOLD', 'RETURNED', 'DAMAGED', 'CORRECTION', 'CANCELLED'));

COMMENT ON COLUMN product.stock_movement.source_reference IS 'Checkout in order-service that caused the change, by value only';
