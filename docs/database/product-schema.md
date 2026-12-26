# Product Service — Database Schema (`product`)

`product` and `category` also carry `reference_id`, `active_code` (`ACTV`/`INACTV`), `version`, and the created/updated columns every service uses.

## `category`

| Column | Type | Notes |
|---|---|---|
| `name` | VARCHAR(100) | Unique, ignoring case |
| `description` | VARCHAR(500) | |
| `sort_order` | INTEGER | Lower comes first |

## `product`

| Column | Type | Notes |
|---|---|---|
| `seller_party_reference_id` | VARCHAR(100) | Party in party-service, by value only. Never changes |
| `seller_name` | VARCHAR(255) | Copy taken when the product was last saved, so it can lag behind a renamed party |
| `category_id` | BIGINT | → `category` |
| `sku` | VARCHAR(64) | Unique per seller, ignoring case |
| `name`, `description` | VARCHAR(200), TEXT | |
| `price` | NUMERIC(12,2) | More than zero |
| `currency_code` | CHAR(3) | |
| `stock_quantity` | INTEGER | Never below zero |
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
