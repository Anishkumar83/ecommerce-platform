-- V2__add_order_line_size.sql
-- The size that was bought. Null for products without sizes, and for orders placed before there were any.
ALTER TABLE orders.order_line ADD COLUMN size_code VARCHAR(10);
