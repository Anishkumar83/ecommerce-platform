-- V3__add_returns.sql
-- Customers send things back, for their money or for another size.

CREATE TABLE orders.return_request (
    id                    BIGSERIAL PRIMARY KEY,
    reference_id          VARCHAR(100)   NOT NULL UNIQUE,
    order_id              BIGINT         NOT NULL REFERENCES orders.customer_order (id),
    kind_code             VARCHAR(20)    NOT NULL,
    reason_code           VARCHAR(30)    NOT NULL,
    note                  VARCHAR(500),
    status_code           VARCHAR(20)    NOT NULL DEFAULT 'REQUESTED',
    refund_amount         NUMERIC(14, 2) NOT NULL DEFAULT 0,
    stock_held            BOOLEAN        NOT NULL DEFAULT FALSE,
    restock_pending       BOOLEAN        NOT NULL DEFAULT FALSE,
    replacement_order_id  BIGINT REFERENCES orders.customer_order (id),
    version               BIGINT         NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by            VARCHAR(255)   NOT NULL,
    updated_by            VARCHAR(255)   NOT NULL,
    CONSTRAINT chk_return_kind CHECK (kind_code IN ('RETURN', 'EXCHANGE')),
    CONSTRAINT chk_return_reason CHECK (reason_code IN ('TOO_SMALL', 'TOO_BIG', 'NOT_AS_SHOWN', 'DAMAGED', 'CHANGED_MIND', 'OTHER')),
    CONSTRAINT chk_return_status CHECK (status_code IN ('REQUESTED', 'APPROVED', 'RECEIVED', 'COMPLETED', 'REJECTED', 'CANCELLED')),
    CONSTRAINT chk_return_refund CHECK (refund_amount >= 0)
);
CREATE INDEX idx_return_order ON orders.return_request (order_id);
CREATE INDEX idx_return_status ON orders.return_request (status_code, id DESC);
CREATE INDEX idx_return_loose_ends ON orders.return_request (id) WHERE stock_held OR restock_pending;

CREATE TABLE orders.return_line (
    return_id      BIGINT  NOT NULL REFERENCES orders.return_request (id),
    order_line_id  BIGINT  NOT NULL REFERENCES orders.order_line (id),
    quantity       INTEGER NOT NULL,
    new_size_code  VARCHAR(10),
    PRIMARY KEY (return_id, order_line_id),
    CONSTRAINT chk_return_line_quantity CHECK (quantity > 0)
);
CREATE INDEX idx_return_line_order_line ON orders.return_line (order_line_id);

CREATE TABLE orders.return_event (
    id           BIGSERIAL PRIMARY KEY,
    return_id    BIGINT       NOT NULL REFERENCES orders.return_request (id),
    status_code  VARCHAR(20)  NOT NULL,
    note         VARCHAR(500),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by   VARCHAR(255) NOT NULL
);
CREATE INDEX idx_return_event_return ON orders.return_event (return_id, id);

ALTER TABLE orders.customer_order ADD COLUMN exchange BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN orders.customer_order.exchange IS 'Replaces something that was sent back. Its total is 0, but its lines keep the price that was paid, in case they come back too';
COMMENT ON COLUMN orders.return_request.stock_held IS 'product-service may hold the new size for this exchange, under the reference of the return';
COMMENT ON COLUMN orders.return_request.restock_pending IS 'The goods are back and can be sold again, but product-service may not have counted them yet';
COMMENT ON COLUMN orders.return_request.refund_amount IS 'What the customer gets back. 0 for an exchange';
