-- V3__add_subcategories_and_attributes.sql
-- Categories get one level below them, and products get details such as fabric or pattern.
-- Structure only: existing categories stay at the top and existing products have no details.

ALTER TABLE product.category ADD COLUMN parent_id BIGINT REFERENCES product.category (id);
ALTER TABLE product.category ADD CONSTRAINT chk_category_parent CHECK (parent_id <> id);
CREATE INDEX idx_category_parent ON product.category (parent_id);
DROP INDEX product.uq_category_name;
CREATE UNIQUE INDEX uq_category_name ON product.category (COALESCE(parent_id, 0), LOWER(name));

CREATE TABLE product.attribute (
    id            BIGSERIAL PRIMARY KEY,
    reference_id  VARCHAR(100) NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    multiple      BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    active_code   VARCHAR(10)  NOT NULL DEFAULT 'ACTV',
    version       BIGINT       NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_attribute_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
CREATE UNIQUE INDEX uq_attribute_name ON product.attribute (LOWER(name));

CREATE TABLE product.attribute_option (
    id            BIGSERIAL PRIMARY KEY,
    reference_id  VARCHAR(100) NOT NULL UNIQUE,
    attribute_id  BIGINT       NOT NULL REFERENCES product.attribute (id),
    name          VARCHAR(100) NOT NULL,
    color_hex     VARCHAR(7),
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    active_code   VARCHAR(10)  NOT NULL DEFAULT 'ACTV',
    version       BIGINT       NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    -- Deferred, so that one save can swap the names of two options.
    CONSTRAINT uq_attribute_option_name UNIQUE (attribute_id, name) DEFERRABLE INITIALLY DEFERRED,
    CONSTRAINT chk_attribute_option_color CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT chk_attribute_option_active CHECK (active_code IN ('ACTV', 'INACTV'))
);

CREATE TABLE product.category_attribute (
    category_id   BIGINT  NOT NULL REFERENCES product.category (id),
    attribute_id  BIGINT  NOT NULL REFERENCES product.attribute (id),
    required      BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (category_id, attribute_id)
);

CREATE TABLE product.product_attribute_option (
    product_id  BIGINT NOT NULL REFERENCES product.product (id),
    option_id   BIGINT NOT NULL REFERENCES product.attribute_option (id),
    PRIMARY KEY (product_id, option_id)
);
CREATE INDEX idx_product_attribute_option_option ON product.product_attribute_option (option_id);

COMMENT ON COLUMN product.category.parent_id IS 'Null at the top. A category with a parent has no children: the service checks this';
COMMENT ON TABLE product.attribute IS 'A kind of product detail, such as fabric';
COMMENT ON COLUMN product.attribute.multiple IS 'Whether one product may have several options of it';
COMMENT ON TABLE product.attribute_option IS 'One choice within an attribute, such as cotton';
COMMENT ON TABLE product.category_attribute IS 'Which details products of a category have. Subcategories also use those of their parent';
COMMENT ON TABLE product.product_attribute_option IS 'The options chosen for a product';
