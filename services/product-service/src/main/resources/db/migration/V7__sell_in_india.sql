-- V7__sell_in_india.sql
-- The shop sells in India only: prices are in rupees, and sellers say which parts of the country they deliver to.

-- Older prices become rupees, at round rates, ending in 9 like prices in a shop.
CREATE FUNCTION pg_temp.rupees(amount NUMERIC, currency TEXT) RETURNS NUMERIC AS $$
    SELECT GREATEST(9, ROUND(amount * CASE currency WHEN 'EUR' THEN 92 WHEN 'GBP' THEN 108 ELSE 85 END / 10) * 10 - 1)
$$ LANGUAGE sql;

UPDATE product.product
SET price = pg_temp.rupees(price, currency_code),
    deal_price = CASE WHEN deal_price IS NULL THEN NULL
                      ELSE LEAST(pg_temp.rupees(deal_price, currency_code), pg_temp.rupees(price, currency_code) - 1) END,
    currency_code = 'INR', version = version + 1
WHERE currency_code <> 'INR';

ALTER TABLE product.product ADD CONSTRAINT chk_product_currency CHECK (currency_code = 'INR');

CREATE TABLE product.pincode (
    pincode     CHAR(6)      PRIMARY KEY,
    city        VARCHAR(100) NOT NULL,
    state       VARCHAR(60)  NOT NULL,
    areas       TEXT         NOT NULL DEFAULT '',
    checked_at  TIMESTAMPTZ,
    CONSTRAINT chk_pincode CHECK (pincode ~ '^[1-9][0-9]{5}$')
);

CREATE TABLE product.seller_delivery (
    id                         BIGSERIAL    PRIMARY KEY,
    seller_party_reference_id  VARCHAR(100) NOT NULL UNIQUE,
    all_india                  BOOLEAN      NOT NULL DEFAULT TRUE,
    version                    BIGINT       NOT NULL DEFAULT 0,
    created_at                 TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                 TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                 VARCHAR(255) NOT NULL,
    updated_by                 VARCHAR(255) NOT NULL
);

CREATE TABLE product.seller_delivery_rule (
    delivery_id  BIGINT      NOT NULL REFERENCES product.seller_delivery (id),
    kind_code    VARCHAR(10) NOT NULL,
    place        VARCHAR(60) NOT NULL,
    allowed      BOOLEAN     NOT NULL,
    PRIMARY KEY (delivery_id, kind_code, place),
    CONSTRAINT chk_delivery_rule_kind CHECK (kind_code IN ('STATE', 'PIN')),
    CONSTRAINT chk_delivery_rule_pin CHECK (kind_code <> 'PIN' OR place ~ '^[1-9][0-9]{1,5}$')
);

COMMENT ON TABLE product.pincode IS 'Master of all PIN codes. Answers when the service of India Post does not, and decides which state a PIN code is in';
COMMENT ON COLUMN product.pincode.areas IS 'Names of the post offices, separated by |';
COMMENT ON COLUMN product.pincode.checked_at IS 'When India Post last confirmed it. Null for what came with the directory';
COMMENT ON TABLE product.seller_delivery IS 'Where a seller delivers. A seller without a row delivers all over India';
COMMENT ON COLUMN product.seller_delivery.all_india IS 'What goes for places without a rule';
COMMENT ON TABLE product.seller_delivery_rule IS 'The most precise rule wins: the longest matching PIN, then the state. A PIN of 2 to 5 digits stands for all that begin with it';
