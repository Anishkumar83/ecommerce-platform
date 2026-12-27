-- V6__add_home_page_and_deals.sql
-- The front page of the shop, put together by staff, and products that cost less for a while.

CREATE TABLE product.home_section (
    id            BIGSERIAL PRIMARY KEY,
    reference_id  VARCHAR(100) NOT NULL UNIQUE,
    kind_code     VARCHAR(20)  NOT NULL,
    title         VARCHAR(150),
    subtitle      VARCHAR(300),
    content       JSONB        NOT NULL DEFAULT '{}'::jsonb,
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    active_code   VARCHAR(10)  NOT NULL DEFAULT 'ACTV',
    starts_at     TIMESTAMPTZ,
    ends_at       TIMESTAMPTZ,
    version       BIGINT       NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_home_section_kind CHECK (kind_code IN ('BANNERS', 'TILES', 'PRODUCTS', 'CATEGORIES', 'STORIES', 'PROMISES', 'COLOURS', 'GLANCE')),
    CONSTRAINT chk_home_section_active CHECK (active_code IN ('ACTV', 'INACTV')),
    CONSTRAINT chk_home_section_time CHECK (ends_at > starts_at)
);

CREATE TABLE product.shop_image (
    id            BIGSERIAL PRIMARY KEY,
    reference_id  VARCHAR(100) NOT NULL UNIQUE,
    content_type  VARCHAR(50)  NOT NULL,
    data          BYTEA        NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_shop_image_type CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp'))
);

ALTER TABLE product.product ADD COLUMN deal_price NUMERIC(12, 2);
ALTER TABLE product.product ADD COLUMN deal_starts_at TIMESTAMPTZ;
ALTER TABLE product.product ADD COLUMN deal_ends_at TIMESTAMPTZ;
ALTER TABLE product.product ADD CONSTRAINT chk_product_deal CHECK (
    (deal_price IS NULL AND deal_starts_at IS NULL AND deal_ends_at IS NULL)
    OR (deal_price > 0 AND deal_price < price AND deal_starts_at IS NOT NULL AND deal_ends_at > deal_starts_at));
CREATE INDEX idx_product_deal ON product.product (deal_ends_at) WHERE deal_price IS NOT NULL;

COMMENT ON TABLE product.home_section IS 'One part of the front page of the shop';
COMMENT ON COLUMN product.home_section.content IS 'What depends on the kind: banners and their pictures, size and speed, or which products to show. See HomeContent';
COMMENT ON TABLE product.shop_image IS 'Pictures of the front page. An image never changes, and goes when no section uses it any more';
COMMENT ON COLUMN product.product.deal_price IS 'What customers pay between deal_starts_at and deal_ends_at. price stays the ordinary one';

-- The front page as it was before it could be changed.
INSERT INTO product.home_section (reference_id, kind_code, title, content, sort_order) VALUES
 ('HOME-START-STORIES',    'STORIES',    NULL, '{}', 1),
 ('HOME-START-PROMISES',   'PROMISES',   NULL, '{}', 2),
 ('HOME-START-NEW',        'PRODUCTS',   'New in the shop', '{"source": "NEWEST", "count": 9, "layout": "RAIL"}', 3),
 ('HOME-START-COLOURS',    'COLOURS',    'What colour are you in the mood for?', '{}', 4),
 ('HOME-START-CATEGORIES', 'CATEGORIES', NULL, '{}', 5),
 ('HOME-START-GLANCE',     'GLANCE',     NULL, '{}', 6);
