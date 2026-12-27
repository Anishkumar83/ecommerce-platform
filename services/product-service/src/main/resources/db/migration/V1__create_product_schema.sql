-- V1__create_product_schema.sql
-- Products sold on the platform, the categories they sit in, and every change to their stock.
-- seller_party_reference_id points at a party in party-service by value only: no cross-schema foreign key.

CREATE SCHEMA IF NOT EXISTS product;

CREATE TABLE product.category (
    id            BIGSERIAL PRIMARY KEY,
    reference_id  VARCHAR(100) NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    description   VARCHAR(500),
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    active_code   VARCHAR(10)  NOT NULL DEFAULT 'ACTV',
    version       BIGINT       NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_category_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
CREATE UNIQUE INDEX uq_category_name ON product.category (LOWER(name));

CREATE TABLE product.product (
    id                         BIGSERIAL PRIMARY KEY,
    reference_id               VARCHAR(100)   NOT NULL UNIQUE,
    seller_party_reference_id  VARCHAR(100)   NOT NULL,
    seller_name                VARCHAR(255)   NOT NULL,
    category_id                BIGINT         NOT NULL REFERENCES product.category (id),
    sku                        VARCHAR(64)    NOT NULL,
    name                       VARCHAR(200)   NOT NULL,
    description                TEXT,
    price                      NUMERIC(12, 2) NOT NULL,
    currency_code              CHAR(3)        NOT NULL,
    stock_quantity             INTEGER        NOT NULL DEFAULT 0,
    low_stock_threshold        INTEGER        NOT NULL DEFAULT 5,
    status_code                VARCHAR(30)    NOT NULL DEFAULT 'DRAFT',
    active_code                VARCHAR(10)    NOT NULL DEFAULT 'ACTV',
    version                    BIGINT         NOT NULL DEFAULT 0,
    created_at                 TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                 TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                 VARCHAR(100)   NOT NULL DEFAULT 'SYSTEM',
    updated_by                 VARCHAR(100)   NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_product_price CHECK (price > 0),
    CONSTRAINT chk_product_stock CHECK (stock_quantity >= 0),
    CONSTRAINT chk_product_threshold CHECK (low_stock_threshold >= 0),
    CONSTRAINT chk_product_status CHECK (status_code IN ('DRAFT', 'ACTIVE', 'ARCHIVED')),
    CONSTRAINT chk_product_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
CREATE UNIQUE INDEX uq_product_seller_sku ON product.product (seller_party_reference_id, UPPER(sku));
CREATE INDEX idx_product_category ON product.product (category_id);
CREATE INDEX idx_product_status ON product.product (status_code);

CREATE TABLE product.stock_movement (
    id               BIGSERIAL PRIMARY KEY,
    reference_id     VARCHAR(100) NOT NULL UNIQUE,
    product_id       BIGINT       NOT NULL REFERENCES product.product (id),
    quantity_change  INTEGER      NOT NULL,
    quantity_after   INTEGER      NOT NULL,
    reason_code      VARCHAR(30)  NOT NULL,
    note             VARCHAR(500),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by       VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_stock_movement_change CHECK (quantity_change <> 0),
    CONSTRAINT chk_stock_movement_reason CHECK (reason_code IN ('RECEIVED', 'SOLD', 'RETURNED', 'DAMAGED', 'CORRECTION'))
);
CREATE INDEX idx_stock_movement_product ON product.stock_movement (product_id, id DESC);
CREATE INDEX idx_stock_movement_created ON product.stock_movement (created_at);

COMMENT ON TABLE product.category IS 'Groups of products, in the order the shop shows them';
COMMENT ON TABLE product.product IS 'One item a seller offers. Price and stock are for the item as a whole: there are no variants';
COMMENT ON COLUMN product.product.seller_party_reference_id IS 'Party in party-service that holds the SELLER role. Value reference only';
COMMENT ON COLUMN product.product.seller_name IS 'Copy of the seller name when the product was saved, so lists need no call to party-service';
COMMENT ON COLUMN product.product.stock_quantity IS 'Units on hand. Changed only together with a stock_movement row';
COMMENT ON TABLE product.stock_movement IS 'Append-only history of stock changes';
