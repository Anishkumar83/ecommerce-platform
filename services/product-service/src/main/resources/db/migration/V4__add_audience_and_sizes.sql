-- V4__add_audience_and_sizes.sql
-- Who a product is made for, and stock counted per size.
-- Existing categories and products are unchanged: nobody asks for an audience or a size until a category says so.

ALTER TABLE product.category ADD COLUMN audience_code VARCHAR(10);
ALTER TABLE product.category ADD COLUMN size_scale_code VARCHAR(20);
ALTER TABLE product.category ADD CONSTRAINT chk_category_audience CHECK (audience_code IN ('WOMEN', 'MEN', 'CHOOSE', 'NONE'));
ALTER TABLE product.category ADD CONSTRAINT chk_category_size_scale CHECK (size_scale_code IN ('CLOTHES', 'WAIST', 'SHOES', 'NONE'));

ALTER TABLE product.product ADD COLUMN audience_code VARCHAR(10);
ALTER TABLE product.product ADD CONSTRAINT chk_product_audience CHECK (audience_code IN ('WOMEN', 'MEN', 'UNISEX'));

CREATE TABLE product.product_size (
    product_id      BIGINT      NOT NULL REFERENCES product.product (id),
    size_code       VARCHAR(10) NOT NULL,
    sort_order      INTEGER     NOT NULL,
    stock_quantity  INTEGER     NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, size_code),
    CONSTRAINT chk_product_size_stock CHECK (stock_quantity >= 0)
);

ALTER TABLE product.stock_movement ADD COLUMN size_code VARCHAR(10);

COMMENT ON COLUMN product.category.audience_code IS 'WOMEN or MEN for all products in it, CHOOSE when the seller says it per product, NONE when it does not matter. Null: as in the parent category';
COMMENT ON COLUMN product.category.size_scale_code IS 'Which sizes its products come in, or NONE. Null: as in the parent category';
COMMENT ON COLUMN product.product.audience_code IS 'Null when it does not matter, as for a lamp';
COMMENT ON TABLE product.product_size IS 'Sizes a product comes in, with their stock. product.stock_quantity is always their sum. Products without sizes have no rows';
COMMENT ON COLUMN product.stock_movement.size_code IS 'Null for products without sizes. quantity_after counts all sizes together';
