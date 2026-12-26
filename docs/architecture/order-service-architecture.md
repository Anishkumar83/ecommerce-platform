# Order Service — Architecture

Port 8085, schema `orders`. Turns a cart into orders and follows them until they are delivered.

## Placing an order

Stock lives in product-service, so one purchase spans two databases.

1. Save a `checkout` as `PENDING`. The browser's request id is unique per customer, so sending it again returns the first result.
2. Ask product-service to reserve the stock. It checks price, stock and seller, and takes everything or nothing.
3. In one transaction, mark the checkout `COMPLETED` and create one order per seller and currency.

If step 2 or 3 fails, the checkout moves to `UNDOING`, the stock is released, and it becomes `FAILED`. A job runs every minute and does the same for checkouts stuck for more than five minutes. It also retries stock of cancelled orders. Releasing twice changes nothing, so the job may run on several instances at once.

## Who sees what

| Permission | Allows |
|---|---|
| `ORDER_PLACE` | Customers: `/checkout`, `/mine`, `/mine/detail`, `/mine/cancel`, always limited to their own orders |
| `ORDER_READ` | Back office: `/search`, `/detail`, `/stats` |
| `ORDER_WRITE` | Back office: `/status` |
| `ORDER_ALL` | Staff: orders of every seller. Without it, only those of sellers the login is linked to in party-service |

All `POST` under `/api/v1/order`. Somebody else's order answers 404.

## Rules

- `PLACED` → `PACKED` → `SHIPPED` → `DELIVERED`, never back. The seller can cancel until it is shipped, the customer until it is packed.
- An order keeps its own copy of names, prices, picture and address.
- Payment is on delivery. There is no payment provider, so the shop has no card form.

## Not included

Online payment, returns and refunds, delivery costs and taxes, emails to customers, and splitting one order over several parcels.
