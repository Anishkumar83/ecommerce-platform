# Order Service — Architecture

Port 8085, schema `orders`. Turns a cart into orders and follows them until they are delivered.

## Placing an order

Stock lives in product-service, so one purchase spans two databases.

1. Save a `checkout` as `PENDING`. The browser's request id is unique per customer, so sending it again returns the first result.
2. Ask product-service to reserve the stock. It checks price, stock, seller and whether the seller delivers to the PIN code of the address, and takes everything or nothing.
3. In one transaction, mark the checkout `COMPLETED` and create one order per seller.

If step 2 or 3 fails, the checkout moves to `UNDOING`, the stock is released, and it becomes `FAILED`. A job runs every minute and does the same for checkouts stuck for more than five minutes. It also retries stock of cancelled orders. Releasing twice changes nothing, so the job may run on several instances at once.

## Who sees what

| Permission | Allows |
|---|---|
| `ORDER_PLACE` | Customers: `/checkout`, `/mine`, `/mine/detail`, `/mine/cancel`, `/mine/return/create`, `/mine/return/cancel`, `/mine/address/*`, always limited to their own orders |
| `ORDER_READ` | Back office: `/search`, `/detail`, `/stats`, `/return/search`, `/return/detail` |
| `ORDER_WRITE` | Back office: `/status`, `/return/status` |
| `ORDER_ALL` | Staff: orders of every seller. Without it, only those of sellers the login is linked to in party-service |

All `POST` under `/api/v1/order`. Somebody else's order answers 404.

## Returns and exchanges

Within 30 days of delivery, customers send goods back for their money or for another size. A unit can be part of one open return only; the order row is locked while a return is created.

| Step | Return | Exchange |
|---|---|---|
| `REQUESTED` | | |
| `APPROVED` | The customer sends it | product-service holds the new size, under the reference of the return |
| `RECEIVED` | Goods are back, money is due | skipped |
| `COMPLETED` | The seller has paid the customer | Goods are back, and a new order with a total of 0 brings the new size |

- `REJECTED` needs a reason. The customer can cancel until the goods are back.
- Holding stock spans two databases, so `stock_held` is saved before the stock is taken, and `restock_pending` before goods are counted. A job runs every minute and finishes whatever is still marked.
- The lines of a replacement keep the price that was paid, so it can be sent back for money too. A replacement cannot be cancelled.
- The shop does not move money. `COMPLETED` only records that the seller has.

## Customers

`/customer/summary` and `/customer/search` say what the orders tell about people, across all sellers, so they need `ORDER_ALL`. The accounts themselves are in identity-service; the back office puts both together.

## Addresses

A customer keeps up to 10 addresses, one of them preferred. Changes for one customer run one after the other (advisory lock), so there is never more than one. Checkout still sends the whole address, and the order keeps its own copy. Addresses are in India: a PIN code of 6 digits, a state and an Indian mobile number.

## Rules

- `PLACED` → `PACKED` → `SHIPPED` → `DELIVERED`, never back. The seller can cancel until it is shipped, the customer until it is packed.
- An order keeps its own copy of names, prices, picture and address.
- Payment is on delivery. There is no payment provider, so the shop has no card form.

## Not included

Online payment and refunds, return labels, delivery costs and taxes, emails to customers, and splitting one order over several parcels.
