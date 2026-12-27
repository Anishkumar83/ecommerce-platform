# Product Service — Architecture

Port 8084, schema `product`. Owns what sellers offer: products, categories, product details, prices and stock. `/api/v1/product` serves the back office and order-service, `/api/v1/shop` serves customers.

## Who sees what

| Permission | Allows |
|---|---|
| `PRODUCT_READ` | Reading products, categories and stock |
| `PRODUCT_WRITE` | Adding and changing products and stock |
| `PRODUCT_ALL` | Staff: products of every seller, and changing categories, attributes and options |

Without `PRODUCT_ALL`, a caller works only with sellers their login is linked to. The service finds these by calling party-service's `/api/v1/party/search` with the caller's own token, so the rule about who belongs to which party lives in one place. If party-service is down, sellers get a 502 and staff can still read. Another seller's product answers 404, not 403, so references cannot be probed.

## Endpoints

All `POST` under `/api/v1/product`.

| Path | Permission |
|---|---|
| `/search`, `/detail`, `/stats`, `/sellers`, `/category/list`, `/category/attributes`, `/attribute/list`, `/stock/history`, `/delivery/detail` | `PRODUCT_READ` |
| `/create`, `/update`, `/status`, `/stock/adjust`, `/image/upload` (multipart), `/image/delete`, `/image/main`, `/delivery/save` | `PRODUCT_WRITE` |
| `/category/save`, `/attribute/save`, `/stock/reserve`, `/stock/release` | `PRODUCT_WRITE` and `PRODUCT_ALL` |

Open to everybody, under `/api/v1/shop`: `/products/search`, `/products/filters`, `/products/list`, `/products/detail`, `/categories`, `/home`, `/pincode`, `/delivery`, and `GET /images/{reference}` (see ADR-0010). They never return exact stock, SKUs or anything not on sale.

## Rules

- A new product is a `DRAFT`. Any status can change to any other, but `ACTIVE` needs a seller whose party is `ACTIVE`.
- Categories have two levels at most. A new product, or one that changes category, goes into a category without children. Products already in a category that got children stay valid. The children count even when they are switched off.
- An attribute (fabric) has options (cotton, linen) and is attached to categories. A subcategory also has those of its parent, and its own `required` wins where both attach the same one.
- Required attributes are checked when a product is or becomes `ACTIVE`, so drafts may be incomplete. A product already on sale is checked the next time it is saved.
- Attributes and options are switched off, never deleted. A product keeps an option that was switched off after it was chosen, but nobody can newly choose it and it is no shop filter.
- The version of an attribute also protects its options, because they are only saved together.
- The shop search and its filters build their conditions in one place, `ProductRepositoryImpl.addShopConditions`, so a filter's number is what the search then finds. Options of one attribute widen a search, different attributes narrow it. The counts of an attribute ignore what is chosen in that same attribute, and the price range ignores the chosen price.
- The shop shows only sellers whose party is `ACTIVE`. The list comes from party-service with a service token and is remembered for a minute, so suspending a seller empties their shelf within a minute. If party-service is down, the last known list is used.
- `/stock/reserve` takes stock for a whole checkout or none of it, and refuses if a price differs from what the customer saw. `/stock/release` gives back what a checkout still holds, so repeating it is safe.
- Pictures are recognised by their first bytes, at most 5 MB each and 8 per product. The browser shrinks them to 1600 pixels first.
- Stock changes in one SQL statement that refuses to go below zero, so simultaneous sales cannot oversell. Each change adds a `stock_movement` row in the same transaction.
- A product cannot move to another seller. A retired category keeps its products but takes no new ones.

## Demo content

In development, `ProductDemoSeeder` adds what is missing from `demo-catalogue.json` at every start and changes nothing that exists. There are two exceptions. A demo product that still sits in its original top category without options gets its subcategory and options. A demo category without any attributes gets those from the file, so remove them from the file to get rid of them for good.

## Audience and sizes

- A category says who its products are for and which sizes there are. A subcategory follows its parent unless it says otherwise. Making a category "all for women" also marks the products already in it.
- A product on sale needs an audience where the category leaves it open, and at least one size where the category has sizes.
- Every size has its own stock. `product.stock_quantity` is their sum, changed in the same transaction, so lists and dashboards need not know about sizes.
- Units without a size cannot be guessed into one: the stock has to go to 0 before a product gets its first sizes. A size leaves only when it has no stock.
- Released stock goes back to the size it came from. If the seller has dropped that size since, it goes to the smallest one left, so that no unit gets lost.
- In shop searches, audience and size travel in `optionReferenceIds` like any other choice: `AUDIENCE-MEN`, `SIZE-M`. Choosing women or men includes unisex.

## Front page and deals

- Staff put the front page together (`/home/*`, needs `PRODUCT_ALL`). `/api/v1/shop/home` returns only what customers see right now, with the products filled in. A section of products without any is left out.
- Banners link within the shop only: a kind and a target, never an address.
- "Trending" counts units bought in the last 30 days, less those that came back, from `stock_movement`. A product nobody bought never shows as trending.
- A deal is a second price with a start and an end. `Product.getCurrentPrice` and `CURRENT_PRICE` in the repository are the same rule; sorting, filtering, the shop and stock reservation all use it. So an order at the deal price is refused once the deal is over, and the customer is asked to look again.
- The ordinary price cannot drop to the deal price or below while a deal is set.

## India: rupees, PIN codes and delivery areas

- Every price is in rupees (`INR`); the database accepts nothing else.
- `product.pincode` is the master of all PIN codes, filled by V8 from the All India Pincode Directory. `/shop/pincode` asks India Post first (`api.postalpincode.in`, `PINCODE_SERVICE_URL`) and keeps the answer in the master for 30 days. Without a usable answer the master decides, and nobody waits for India Post again for a minute. Only the PIN code is sent there.
- The master's state for a PIN code is never overwritten, because sellers choose states.
- Decisions about delivery (`/shop/delivery`, `/stock/reserve`) read the master first, so buying does not depend on India Post.
- A seller without settings delivers all over India. Otherwise the most precise rule wins: the longest matching PIN (2 to 6 digits), then the state, then "all of India" or "only some states". The rule is in `SellerDelivery.covers`.
- The shop warns on the product page, in the bag and at checkout, but `/stock/reserve` is what refuses. An exchange carries no PIN code: it goes where the order went.
- To load a newer directory, add a migration that updates `product.pincode`.

## Not included

Variants by colour, a price or SKU per size, reviews, several warehouses, delivery areas per product, delivery dates and costs, tiered prices, and per-field change history.
