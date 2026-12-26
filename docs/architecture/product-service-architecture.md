# Product Service — Architecture

Port 8084, schema `product`. Owns what sellers offer: products, categories, prices and stock. `/api/v1/product` serves the back office and order-service, `/api/v1/shop` serves customers.

## Who sees what

| Permission | Allows |
|---|---|
| `PRODUCT_READ` | Reading products, categories and stock |
| `PRODUCT_WRITE` | Adding and changing products and stock |
| `PRODUCT_ALL` | Staff: products of every seller, and changing categories |

Without `PRODUCT_ALL`, a caller works only with sellers their login is linked to. The service finds these by calling party-service's `/api/v1/party/search` with the caller's own token, so the rule about who belongs to which party lives in one place. If party-service is down, sellers get a 502 and staff can still read. Another seller's product answers 404, not 403, so references cannot be probed.

## Endpoints

All `POST` under `/api/v1/product`.

| Path | Permission |
|---|---|
| `/search`, `/detail`, `/stats`, `/sellers`, `/category/list`, `/stock/history` | `PRODUCT_READ` |
| `/create`, `/update`, `/status`, `/stock/adjust`, `/image/upload` (multipart), `/image/delete`, `/image/main` | `PRODUCT_WRITE` |
| `/category/save`, `/stock/reserve`, `/stock/release` | `PRODUCT_WRITE` and `PRODUCT_ALL` |

Open to everybody, under `/api/v1/shop`: `/products/search`, `/products/list`, `/products/detail`, `/categories`, and `GET /images/{reference}` (see ADR-0010). They never return exact stock, SKUs or anything not on sale.

## Rules

- A new product is a `DRAFT`. Any status can change to any other, but `ACTIVE` needs a seller whose party is `ACTIVE`.
- The shop shows only sellers whose party is `ACTIVE`. The list comes from party-service with a service token and is remembered for a minute, so suspending a seller empties their shelf within a minute. If party-service is down, the last known list is used.
- `/stock/reserve` takes stock for a whole checkout or none of it, and refuses if a price differs from what the customer saw. `/stock/release` gives back what a checkout still holds, so repeating it is safe.
- Pictures are recognised by their first bytes, at most 5 MB each and 8 per product. The browser shrinks them to 1600 pixels first.
- Stock changes in one SQL statement that refuses to go below zero, so simultaneous sales cannot oversell. Each change adds a `stock_movement` row in the same transaction.
- A product cannot move to another seller. A retired category keeps its products but takes no new ones.

## Not included

Variants (size, colour), reviews, several warehouses, tiered prices, and per-field change history.
