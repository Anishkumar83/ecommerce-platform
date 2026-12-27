# Product Service — Database Schema (`product`)

`product`, `category`, `attribute` and `attribute_option` also carry `reference_id`, `active_code` (`ACTV`/`INACTV`), `version`, and the created/updated columns every service uses.

## `category`

| Column | Type | Notes |
|---|---|---|
| `audience_code` | VARCHAR(10) | Who its products are for: `WOMEN`, `MEN`, `CHOOSE` (the seller says it per product), `NONE`. Null: as in the parent |
| `size_scale_code` | VARCHAR(20) | `CLOTHES`, `WAIST`, `SHOES`, `NONE`. The sizes themselves are in `SizeScale.java`. Null: as in the parent |
| `parent_id` | BIGINT | → `category`. Null at the top. Two levels at most, checked by the service |
| `name` | VARCHAR(100) | Unique under the same parent, ignoring case |
| `description` | VARCHAR(500) | |
| `sort_order` | INTEGER | Lower comes first |

## `attribute`

| Column | Type | Notes |
|---|---|---|
| `name` | VARCHAR(100) | Such as fabric. Unique, ignoring case |
| `multiple` | BOOLEAN | Whether one product may have several options of it |
| `sort_order` | INTEGER | Lower comes first |

## `attribute_option`

| Column | Type | Notes |
|---|---|---|
| `attribute_id` | BIGINT | → `attribute` |
| `name` | VARCHAR(100) | Such as cotton. Unique within the attribute, checked at commit so that one save can swap two names. The service also ignores case |
| `color_hex` | VARCHAR(7) | `#RRGGBB` for colours, otherwise null |
| `sort_order` | INTEGER | Lower comes first |

## `category_attribute`

Which details products of a category have. Subcategories also use those of their parent. Replaced as a whole when the category is saved, so it has no `version`.

| Column | Type | Notes |
|---|---|---|
| `category_id`, `attribute_id` | BIGINT | Primary key. → `category`, → `attribute` |
| `required` | BOOLEAN | Needed before a product goes on sale |
| `sort_order` | INTEGER | Lower comes first |

## `product_attribute_option`

The options chosen for a product. Replaced as a whole when the product is saved, so it has no `version`.

| Column | Type | Notes |
|---|---|---|
| `product_id`, `option_id` | BIGINT | Primary key. → `product`, → `attribute_option`. Also indexed by `option_id` |

## `product`

| Column | Type | Notes |
|---|---|---|
| `seller_party_reference_id` | VARCHAR(100) | Party in party-service, by value only. Never changes |
| `seller_name` | VARCHAR(255) | Copy taken when the product was last saved, so it can lag behind a renamed party |
| `category_id` | BIGINT | → `category` |
| `sku` | VARCHAR(64) | Unique per seller, ignoring case |
| `name`, `description` | VARCHAR(200), TEXT | |
| `price` | NUMERIC(12,2) | More than zero |
| `currency_code` | CHAR(3) | Always `INR` |
| `stock_quantity` | INTEGER | Never below zero. For a product with sizes, always the sum of `product_size` |
| `deal_price`, `deal_starts_at`, `deal_ends_at` | NUMERIC(12,2), TIMESTAMPTZ | What customers pay between the two times. Lower than `price`; all three or none |
| `audience_code` | VARCHAR(10) | `WOMEN`, `MEN`, `UNISEX`, or null when it does not matter |
| `low_stock_threshold` | INTEGER | At this level or below, the product counts as running low |
| `status_code` | VARCHAR(30) | `DRAFT`, `ACTIVE` (on sale), `ARCHIVED` |

## `stock_movement`

Append-only, so it has no `version`.

| Column | Type | Notes |
|---|---|---|
| `product_id` | BIGINT | → `product` |
| `quantity_change` | INTEGER | Positive adds, negative removes, never zero |
| `quantity_after` | INTEGER | Stock right after this change |
| `reason_code` | VARCHAR(30) | `RECEIVED`, `SOLD`, `RETURNED`, `DAMAGED`, `CORRECTION`, `CANCELLED` (order cancelled in the shop) |
| `note` | VARCHAR(500) | |
| `source_reference` | VARCHAR(100) | Checkout in order-service that caused the change, by value only |

## `product_image`

A picture never changes, so it has no `version`: replacing one means a new row.

| Column | Type | Notes |
|---|---|---|
| `reference_id` | VARCHAR(100) | Part of a public address, so it ends in 128 random bits |
| `product_id` | BIGINT | → `product` |
| `position` | INTEGER | Lowest is the main picture |
| `content_type` | VARCHAR(50) | `image/jpeg`, `image/png`, `image/webp`, found from the file's first bytes |
| `data` | BYTEA | The file, at most 5 MB |

## `product_size`

One row per size a product comes in. Products without sizes have none.

| Column | Type | Notes |
|---|---|---|
| `product_id`, `size_code` | BIGINT, VARCHAR(10) | Primary key. Such as `M`, `42`, or `ONE` for one size |
| `sort_order` | INTEGER | Small to large |
| `stock_quantity` | INTEGER | Never below zero. No `version`: changes are single statements under the lock of the product row |

`stock_movement.size_code` says which size a change belongs to; `quantity_after` counts all sizes together.

## `product_event`

Append-only: who changed a product and how. `event_code` is `CREATED`, `UPDATED`, `PRICE_CHANGED`, `PUT_ON_SALE`, `TAKEN_OFF_SALE`, `ARCHIVED`, `RESTORED`, `PICTURE_ADDED` or `PICTURE_REMOVED`; `detail` holds the old and new price. Stock changes are in `stock_movement`.

## `home_section`

One part of the front page of the shop, in `sort_order`. `kind_code` is `BANNERS`, `TILES`, `PRODUCTS`, `CATEGORIES`, `STORIES`, `PROMISES`, `COLOURS` or `GLANCE`. `content` (JSONB) holds what depends on the kind; its shape and limits are in `HomeContent.java`. Customers see it while `active_code` is `ACTV` and now lies between `starts_at` and `ends_at`, where null means no limit.

## `shop_image`

Pictures of the front page. A picture that no section mentions is deleted a day after its upload, at the next change of the page.

## `pincode`

The master of all PIN codes: `pincode` (CHAR(6), key), `city`, `state`, `areas` (names of the post offices, separated by `|`) and `checked_at`, when India Post last confirmed it (null for what came with the directory).

## `seller_delivery`

Where a seller delivers, at most one row per `seller_party_reference_id`, with `version`. A seller without a row delivers all over India. `all_india` is what goes for places without a rule.

## `seller_delivery_rule`

Exceptions to that: `kind_code` is `STATE` or `PIN`, `place` the name of the state or the first 2 to 6 digits of PIN codes, `allowed` whether the seller delivers there. The longest matching PIN wins, then the state. Replaced as a whole when the settings are saved, guarded by the version of `seller_delivery`.
