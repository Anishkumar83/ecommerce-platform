-- V1__create_orders_schema.sql
-- What customers bought. A checkout is one press of "Place order"; it becomes one order per seller and currency.
-- Customers, sellers and products live in other services and are referenced by value only.

CREATE SCHEMA IF NOT EXISTS orders;

CREATE TABLE orders.checkout (
    id                          BIGSERIAL PRIMARY KEY,
    reference_id                VARCHAR(100) NOT NULL UNIQUE,
    customer_user_reference_id  VARCHAR(100) NOT NULL,
    request_id                  VARCHAR(100) NOT NULL,
    status_code                 VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    created_at                  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_checkout_request UNIQUE (customer_user_reference_id, request_id),
    CONSTRAINT chk_checkout_status CHECK (status_code IN ('PENDING', 'COMPLETED', 'UNDOING', 'FAILED'))
);
CREATE INDEX idx_checkout_open ON orders.checkout (created_at) WHERE status_code IN ('PENDING', 'UNDOING');

CREATE TABLE orders.customer_order (
    id                          BIGSERIAL PRIMARY KEY,
    reference_id                VARCHAR(100)   NOT NULL UNIQUE,
    checkout_id                 BIGINT         NOT NULL REFERENCES orders.checkout (id),
    customer_user_reference_id  VARCHAR(100)   NOT NULL,
    customer_login              VARCHAR(255)   NOT NULL,
    seller_party_reference_id   VARCHAR(100)   NOT NULL,
    seller_name                 VARCHAR(255)   NOT NULL,
    currency_code               CHAR(3)        NOT NULL,
    total_amount                NUMERIC(14, 2) NOT NULL,
    payment_method              VARCHAR(30)    NOT NULL DEFAULT 'ON_DELIVERY',
    status_code                 VARCHAR(30)    NOT NULL DEFAULT 'PLACED',
    recipient_name              VARCHAR(150)   NOT NULL,
    phone                       VARCHAR(40)    NOT NULL,
    address_line1               VARCHAR(200)   NOT NULL,
    address_line2               VARCHAR(200),
    city                        VARCHAR(100)   NOT NULL,
    state                       VARCHAR(100),
    postal_code                 VARCHAR(20)    NOT NULL,
    country_code                VARCHAR(3)     NOT NULL,
    tracking_number             VARCHAR(100),
    stock_released              BOOLEAN        NOT NULL DEFAULT FALSE,
    version                     BIGINT         NOT NULL DEFAULT 0,
    created_at                  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                  VARCHAR(255)   NOT NULL,
    updated_by                  VARCHAR(255)   NOT NULL,
    CONSTRAINT chk_order_status CHECK (status_code IN ('PLACED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT chk_order_payment CHECK (payment_method IN ('ON_DELIVERY'))
);
CREATE INDEX idx_order_checkout ON orders.customer_order (checkout_id);
CREATE INDEX idx_order_customer ON orders.customer_order (customer_user_reference_id, id DESC);
CREATE INDEX idx_order_seller ON orders.customer_order (seller_party_reference_id, id DESC);
CREATE INDEX idx_order_status ON orders.customer_order (status_code);
CREATE INDEX idx_order_created ON orders.customer_order (created_at);

CREATE TABLE orders.order_line (
    id                    BIGSERIAL PRIMARY KEY,
    order_id              BIGINT         NOT NULL REFERENCES orders.customer_order (id),
    product_reference_id  VARCHAR(100)   NOT NULL,
    product_name          VARCHAR(200)   NOT NULL,
    sku                   VARCHAR(64)    NOT NULL,
    image_reference_id    VARCHAR(150),
    unit_price            NUMERIC(12, 2) NOT NULL,
    quantity              INTEGER        NOT NULL,
    CONSTRAINT chk_order_line_quantity CHECK (quantity > 0)
);
CREATE INDEX idx_order_line_order ON orders.order_line (order_id);

CREATE TABLE orders.order_event (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT       NOT NULL REFERENCES orders.customer_order (id),
    status_code  VARCHAR(30)  NOT NULL,
    note         VARCHAR(500),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by   VARCHAR(255) NOT NULL
);
CREATE INDEX idx_order_event_order ON orders.order_event (order_id, id);

COMMENT ON TABLE orders.checkout IS 'One press of "Place order". request_id comes from the browser, so pressing twice does not buy twice';
COMMENT ON COLUMN orders.checkout.status_code IS 'PENDING while stock is being taken, UNDOING while it is given back after a failure';
COMMENT ON TABLE orders.customer_order IS 'What one customer bought from one seller. Keeps its own copy of the address';
COMMENT ON COLUMN orders.customer_order.stock_released IS 'For cancelled orders: product-service has the stock back';
COMMENT ON TABLE orders.order_line IS 'Products as they were when bought. Later changes to a product do not alter it';
COMMENT ON TABLE orders.order_event IS 'Append-only history of an order';
