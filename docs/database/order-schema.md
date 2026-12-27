# Order Service — Database Schema (`orders`)

Customers, sellers and products are referenced by value only.

## `checkout`

One press of "Place order". It is saved before any stock is taken, so a crash leaves a record of what to undo.

| Column | Type | Notes |
|---|---|---|
| `reference_id` | VARCHAR(100) | `CHK...`. product-service stores it with every stock change |
| `customer_user_reference_id` | VARCHAR(100) | User in identity-service |
| `request_id` | VARCHAR(100) | Made up by the browser. Unique per customer, so pressing twice buys once |
| `status_code` | VARCHAR(20) | `PENDING` → `COMPLETED`, or `UNDOING` → `FAILED`. Guarded by the status itself instead of a `version` |

## `customer_order`

What one customer bought from one seller. A checkout can make several.

| Column | Type | Notes |
|---|---|---|
| `reference_id` | VARCHAR(100) | `ORD...` |
| `checkout_id` | BIGINT | → `checkout` |
| `customer_user_reference_id`, `customer_login` | VARCHAR | Who bought it. The login is a copy |
| `seller_party_reference_id`, `seller_name` | VARCHAR | Who sold it. The name is a copy |
| `currency_code`, `total_amount` | CHAR(3), NUMERIC(14,2) | The currency is always `INR` |
| `payment_method` | VARCHAR(30) | Only `ON_DELIVERY` |
| `status_code` | VARCHAR(30) | `PLACED` → `PACKED` → `SHIPPED` → `DELIVERED`; `CANCELLED` from the first two |
| `recipient_name`, `phone`, `address_*`, `city`, `state`, `postal_code`, `country_code` | VARCHAR | The address as it was typed for this order |
| `tracking_number` | VARCHAR(100) | |
| `stock_released` | BOOLEAN | For cancelled orders: product-service has the stock back |
| `version` and the created/updated columns | | As everywhere |

## `order_line`

Products as they were when bought: `product_reference_id`, `product_name`, `sku`, `image_reference_id`, `unit_price`, `quantity`, `size_code` (null for products without sizes). Never changes.

## `order_event`

Append-only history: `status_code`, `note` (shown to the customer), `created_at`, `created_by`.

## `return_request`

| Column | Type | Notes |
|---|---|---|
| `reference_id` | VARCHAR(100) | `RET...`. Also the reference under which product-service holds and counts stock for it |
| `order_id` | BIGINT | → `customer_order` |
| `kind_code` | VARCHAR(20) | `RETURN` (money back) or `EXCHANGE` (another size) |
| `reason_code`, `note` | VARCHAR | `TOO_SMALL`, `TOO_BIG`, `NOT_AS_SHOWN`, `DAMAGED`, `CHANGED_MIND`, `OTHER` |
| `status_code` | VARCHAR(20) | `REQUESTED`, `APPROVED`, `RECEIVED`, `COMPLETED`, `REJECTED`, `CANCELLED` |
| `refund_amount` | NUMERIC(14,2) | 0 for an exchange |
| `stock_held`, `restock_pending` | BOOLEAN | Work that product-service may still have to do |
| `replacement_order_id` | BIGINT | → `customer_order` |
| `version` and the created/updated columns | | As everywhere |

`return_line` says which order lines come back (`quantity`, `new_size_code`), `return_event` is the append-only history. `customer_order.exchange` marks orders that replace returned goods.

## `customer_address`

The address book of a customer: `reference_id` (`ADR...`), `customer_user_reference_id` and the same address columns as `customer_order`, here only for India: a `state`, a PIN code of 6 digits and `country_code` `IN`. At most one per customer is `preferred` (partial unique index), and checkout starts with it. Orders do not point here: they keep their own copy, so an address can be changed or deleted freely.
