-- V5__sell_in_india.sql
-- The shop sells in India only. Older amounts become rupees by the same sum as in product-service V7.

CREATE FUNCTION pg_temp.rupees(amount NUMERIC, currency TEXT) RETURNS NUMERIC AS $$
    SELECT GREATEST(9, ROUND(amount * CASE currency WHEN 'EUR' THEN 92 WHEN 'GBP' THEN 108 ELSE 85 END / 10) * 10 - 1)
$$ LANGUAGE sql;

UPDATE orders.order_line l SET unit_price = pg_temp.rupees(l.unit_price, o.currency_code)
FROM orders.customer_order o WHERE o.id = l.order_id AND o.currency_code <> 'INR';

UPDATE orders.return_request r SET refund_amount = (SELECT SUM(l.unit_price * x.quantity) FROM orders.return_line x JOIN orders.order_line l ON l.id = x.order_line_id WHERE x.return_id = r.id)
FROM orders.customer_order o WHERE o.id = r.order_id AND o.currency_code <> 'INR' AND r.kind_code = 'RETURN';

UPDATE orders.customer_order o SET currency_code = 'INR', version = version + 1,
       total_amount = CASE WHEN o.exchange THEN 0 ELSE (SELECT SUM(l.unit_price * l.quantity) FROM orders.order_line l WHERE l.order_id = o.id) END
WHERE o.currency_code <> 'INR';

ALTER TABLE orders.customer_order ADD CONSTRAINT chk_order_currency CHECK (currency_code = 'INR');

-- Nothing can be sent to these any more. Orders keep the address they went to.
DELETE FROM orders.customer_address WHERE country_code <> 'IN' OR postal_code !~ '^[1-9][0-9]{5}$' OR state IS NULL;
ALTER TABLE orders.customer_address ALTER COLUMN state SET NOT NULL;
ALTER TABLE orders.customer_address ADD CONSTRAINT chk_address_india CHECK (country_code = 'IN' AND postal_code ~ '^[1-9][0-9]{5}$');
