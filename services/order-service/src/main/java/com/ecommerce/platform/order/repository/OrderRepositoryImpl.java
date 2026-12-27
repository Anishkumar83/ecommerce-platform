package com.ecommerce.platform.order.repository;

import com.ecommerce.platform.order.dto.response.AddressResponse;
import com.ecommerce.platform.order.dto.response.CustomerSummaryResponse;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.order.domain.Checkout;
import com.ecommerce.platform.order.domain.CustomerOrder;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.response.CurrencyTotal;
import com.ecommerce.platform.order.dto.response.DailyOrders;
import com.ecommerce.platform.order.dto.response.OrderEventResponse;
import com.ecommerce.platform.order.dto.response.OrderLineResponse;
import com.ecommerce.platform.order.dto.response.OrderStatsResponse;
import com.ecommerce.platform.order.dto.response.TopProduct;
import com.ecommerce.platform.order.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class OrderRepositoryImpl implements OrderRepository {

    private static final String SELECT = "SELECT o.*, c.reference_id AS checkout_reference_id FROM orders.customer_order o "
            + "JOIN orders.checkout c ON c.id = o.checkout_id WHERE 1=1";
    private static final String RECENT = " AND o.created_at >= CURRENT_DATE - 29 AND o.status_code <> 'CANCELLED'";

    /** Money of order o that went back, or is about to, because the goods are back. */
    private static final String PAID_BACK = "COALESCE((SELECT SUM(r.refund_amount) FROM orders.return_request r WHERE r.order_id = o.id AND r.status_code IN ('RECEIVED', 'COMPLETED')), 0)";

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    private record LineOfOrder(Long orderId, OrderLineResponse line) {
    }

    private static final RowMapper<Checkout> CHECKOUT = (rs, rowNum) ->
            new Checkout(rs.getLong("id"), rs.getString("reference_id"), rs.getString("status_code"));

    private static final RowMapper<CustomerOrder> ORDER = (rs, rowNum) -> CustomerOrder.builder()
            .id(rs.getLong("id"))
            .referenceId(rs.getString("reference_id"))
            .checkoutId(rs.getLong("checkout_id"))
            .checkoutReferenceId(rs.getString("checkout_reference_id"))
            .customerUserReferenceId(rs.getString("customer_user_reference_id"))
            .customerLogin(rs.getString("customer_login"))
            .sellerPartyReferenceId(rs.getString("seller_party_reference_id"))
            .sellerName(rs.getString("seller_name"))
            .currencyCode(rs.getString("currency_code"))
            .totalAmount(rs.getBigDecimal("total_amount"))
            .paymentMethod(rs.getString("payment_method"))
            .statusCode(rs.getString("status_code"))
            .recipientName(rs.getString("recipient_name"))
            .phone(rs.getString("phone"))
            .addressLine1(rs.getString("address_line1"))
            .addressLine2(rs.getString("address_line2"))
            .city(rs.getString("city"))
            .state(rs.getString("state"))
            .postalCode(rs.getString("postal_code"))
            .countryCode(rs.getString("country_code"))
            .trackingNumber(rs.getString("tracking_number"))
            .exchange(rs.getBoolean("exchange"))
            .version(rs.getLong("version"))
            .createdAt(rs.getTimestamp("created_at").toInstant())
            .updatedAt(rs.getTimestamp("updated_at").toInstant())
            .updatedBy(rs.getString("updated_by"))
            .build();

    @Override
    public Optional<Checkout> startCheckout(String referenceId, String customer, String requestId) {
        int inserted = jdbcUpdateExecutor.update("INSERT INTO orders.checkout (reference_id, customer_user_reference_id, request_id) VALUES (?, ?, ?) "
                + "ON CONFLICT (customer_user_reference_id, request_id) DO NOTHING", referenceId, customer, requestId);
        return inserted == 0 ? Optional.empty() : findCheckout(customer, requestId);
    }

    @Override
    public Optional<Checkout> findCheckout(String customer, String requestId) {
        return jdbcQueryExecutor.queryForOptional("SELECT * FROM orders.checkout WHERE customer_user_reference_id = ? AND request_id = ?",
                CHECKOUT, customer, requestId);
    }

    @Override
    public boolean moveCheckout(Long id, String from, String to) {
        return jdbcUpdateExecutor.update("UPDATE orders.checkout SET status_code = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status_code = ?",
                to, id, from) == 1;
    }

    @Override
    public List<Checkout> findStuckCheckouts(Instant before) {
        return jdbcQueryExecutor.queryForList("SELECT * FROM orders.checkout WHERE status_code IN ('PENDING', 'UNDOING') AND created_at < ? "
                + "ORDER BY id LIMIT 50", CHECKOUT, Timestamp.from(before));
    }

    @Override
    public CustomerOrder save(CustomerOrder o, List<OrderLineResponse> lines) {
        jdbcUpdateExecutor.update("INSERT INTO orders.customer_order (reference_id, checkout_id, customer_user_reference_id, customer_login, "
                        + "seller_party_reference_id, seller_name, currency_code, total_amount, payment_method, status_code, recipient_name, phone, "
                        + "address_line1, address_line2, city, state, postal_code, country_code, created_by, updated_by, exchange) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                o.getReferenceId(), o.getCheckoutId(), o.getCustomerUserReferenceId(), o.getCustomerLogin(),
                o.getSellerPartyReferenceId(), o.getSellerName(), o.getCurrencyCode(), o.getTotalAmount(), o.getPaymentMethod(), o.getStatusCode(),
                o.getRecipientName(), o.getPhone(), o.getAddressLine1(), o.getAddressLine2(), o.getCity(), o.getState(), o.getPostalCode(),
                o.getCountryCode(), o.getUpdatedBy(), o.getUpdatedBy(), o.isExchange());
        CustomerOrder saved = findByReferenceId(o.getReferenceId()).orElseThrow();
        for (OrderLineResponse line : lines) {
            jdbcUpdateExecutor.update("INSERT INTO orders.order_line (order_id, product_reference_id, product_name, sku, image_reference_id, unit_price, quantity, size_code) "
                            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    saved.getId(), line.productReferenceId(), line.productName(), line.sku(), line.imageReferenceId(), line.unitPrice(), line.quantity(), line.sizeCode());
        }
        return saved;
    }

    @Override
    public void updateStatus(CustomerOrder o, String statusCode, String trackingNumber, String updatedBy, Long expectedVersion) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE orders.customer_order SET status_code = ?, tracking_number = COALESCE(?, tracking_number), updated_by = ?, "
                        + "updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                statusCode, trackingNumber, updatedBy, o.getId(), expectedVersion), "order", o.getId());
    }

    @Override
    public void addEvent(Long orderId, String statusCode, String note, String createdBy) {
        jdbcUpdateExecutor.update("INSERT INTO orders.order_event (order_id, status_code, note, created_by) VALUES (?, ?, ?, ?)",
                orderId, statusCode, note, createdBy);
    }

    @Override
    public Optional<CustomerOrder> findByReferenceId(String referenceId) {
        return jdbcQueryExecutor.queryForOptional(SELECT + " AND o.reference_id = ?", ORDER, referenceId);
    }

    @Override
    public List<CustomerOrder> findByCheckout(Long checkoutId) {
        return jdbcQueryExecutor.queryForList(SELECT + " AND o.checkout_id = ? ORDER BY o.id", ORDER, checkoutId);
    }

    @Override
    public PageResult<CustomerOrder> findByCustomer(String customer, int page, int size) {
        return paginationExecutor.paginate(SELECT + " AND o.customer_user_reference_id = ? ORDER BY o.id DESC", PageRequest.of(page, size), ORDER, customer);
    }

    @Override
    public PageResult<CustomerOrder> search(OrderSearchRequest request, Collection<String> sellers) {
        StringBuilder sql = new StringBuilder(SELECT);
        List<Object> params = new ArrayList<>();
        limitTo(sellers, sql, params);
        if (request.getQuery() != null && !request.getQuery().isBlank()) {
            sql.append(" AND (o.reference_id ILIKE ? OR o.customer_login ILIKE ? OR o.recipient_name ILIKE ? OR o.seller_name ILIKE ?)");
            params.addAll(Collections.nCopies(4, "%" + request.getQuery().trim() + "%"));
        }
        if (request.getStatusCode() != null && !request.getStatusCode().isBlank()) {
            sql.append(" AND o.status_code = ?");
            params.add(request.getStatusCode());
        }
        if (request.getCustomerUserReferenceId() != null && !request.getCustomerUserReferenceId().isBlank()) {
            sql.append(" AND o.customer_user_reference_id = ?");
            params.add(request.getCustomerUserReferenceId());
        }
        sql.append(" ORDER BY o.id DESC");
        return paginationExecutor.paginate(sql.toString(), PageRequest.of(request.getPage(), request.getSize()), ORDER, params.toArray());
    }

    @Override
    public Map<Long, List<OrderLineResponse>> findLines(Collection<Long> orderIds) {
        if (orderIds.isEmpty()) {
            return Map.of();
        }
        RowMapper<LineOfOrder> row = (rs, rowNum) -> new LineOfOrder(rs.getLong("order_id"), new OrderLineResponse(rs.getString("product_reference_id"),
                rs.getString("product_name"), rs.getString("sku"), rs.getString("image_reference_id"), rs.getBigDecimal("unit_price"), rs.getInt("quantity"), rs.getString("size_code"), rs.getInt("quantity") - rs.getInt("sent_back")));
        return jdbcQueryExecutor.queryForList("SELECT l.*, (SELECT COALESCE(SUM(rl.quantity), 0) FROM orders.return_line rl JOIN orders.return_request r ON r.id = rl.return_id "
                        + "WHERE rl.order_line_id = l.id AND r.status_code NOT IN ('REJECTED', 'CANCELLED')) AS sent_back "
                        + "FROM orders.order_line l WHERE l.order_id IN (" + marks(orderIds) + ") ORDER BY l.id", row, orderIds.toArray())
                .stream().collect(Collectors.groupingBy(LineOfOrder::orderId, Collectors.mapping(LineOfOrder::line, Collectors.toList())));
    }

    @Override
    public List<OrderEventResponse> findEvents(Long orderId) {
        RowMapper<OrderEventResponse> row = (rs, rowNum) -> new OrderEventResponse(rs.getString("status_code"), rs.getString("note"),
                rs.getTimestamp("created_at").toInstant(), rs.getString("created_by"));
        return jdbcQueryExecutor.queryForList("SELECT * FROM orders.order_event WHERE order_id = ? ORDER BY id", row, orderId);
    }

    @Override
    public List<CustomerOrder> findUnreleased() {
        return jdbcQueryExecutor.queryForList(SELECT + " AND o.status_code = 'CANCELLED' AND NOT o.stock_released ORDER BY o.id LIMIT 50", ORDER);
    }

    @Override
    public void markReleased(Long orderId) {
        jdbcUpdateExecutor.update("UPDATE orders.customer_order SET stock_released = TRUE WHERE id = ?", orderId);
    }

    @Override
    public OrderStatsResponse stats(Collection<String> sellers) {
        StringBuilder limit = new StringBuilder();
        List<Object> params = new ArrayList<>();
        limitTo(sellers, limit, params);
        Object[] args = params.toArray();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        RowMapper<Map.Entry<String, Long>> count = (rs, rowNum) -> Map.entry(rs.getString("status_code"), rs.getLong("n"));
        jdbcQueryExecutor.queryForList("SELECT o.status_code, COUNT(*) AS n FROM orders.customer_order o WHERE 1=1" + limit + " GROUP BY o.status_code", count, args)
                .forEach(e -> byStatus.put(e.getKey(), e.getValue()));

        RowMapper<DailyOrders> day = (rs, rowNum) -> new DailyOrders(rs.getDate("day").toLocalDate(), rs.getLong("n"));
        List<DailyOrders> daily = jdbcQueryExecutor.queryForList("SELECT d.day::date AS day, COUNT(o.id) AS n "
                + "FROM generate_series(CURRENT_DATE - 29, CURRENT_DATE, INTERVAL '1 day') AS d(day) "
                + "LEFT JOIN orders.customer_order o ON o.created_at >= d.day AND o.created_at < d.day + INTERVAL '1 day'" + limit
                + " GROUP BY d.day ORDER BY d.day", day, args);

        RowMapper<CurrencyTotal> total = (rs, rowNum) -> new CurrencyTotal(rs.getString("currency_code"), rs.getBigDecimal("amount"));
        List<CurrencyTotal> sales = jdbcQueryExecutor.queryForList("SELECT o.currency_code, SUM(o.total_amount - " + PAID_BACK + ") AS amount FROM orders.customer_order o WHERE 1=1"
                + RECENT + limit + " GROUP BY o.currency_code ORDER BY amount DESC", total, args);

        RowMapper<TopProduct> top = (rs, rowNum) -> new TopProduct(rs.getString("product_reference_id"), rs.getString("name"), rs.getLong("units"));
        List<TopProduct> topProducts = jdbcQueryExecutor.queryForList("SELECT l.product_reference_id, MAX(l.product_name) AS name, SUM(l.quantity) AS units "
                + "FROM orders.order_line l JOIN orders.customer_order o ON o.id = l.order_id WHERE NOT o.exchange" + RECENT + limit
                + " GROUP BY l.product_reference_id ORDER BY units DESC, name LIMIT 6", top, args);
        RowMapper<Long> waiting = (rs, rowNum) -> rs.getLong("n");
        long returnsWaiting = jdbcQueryExecutor.queryForObject("SELECT COUNT(*) AS n FROM orders.return_request r JOIN orders.customer_order o ON o.id = r.order_id "
                + "WHERE r.status_code IN ('REQUESTED', 'RECEIVED')" + limit, waiting, args);
        return new OrderStatsResponse(byStatus, daily, sales, topProducts, returnsWaiting);
    }

    private record Spent(String customer, CurrencyTotal total) {
    }

    @Override
    public List<CustomerSummaryResponse> findCustomers(Collection<String> customers) {
        if (customers.isEmpty()) {
            return List.of();
        }
        String among = " o.customer_user_reference_id IN (" + marks(customers) + ")";
        RowMapper<Spent> money = (rs, rowNum) -> new Spent(rs.getString("customer"), new CurrencyTotal(rs.getString("currency_code"), rs.getBigDecimal("amount")));
        Map<String, List<CurrencyTotal>> spent = jdbcQueryExecutor.queryForList("SELECT o.customer_user_reference_id AS customer, o.currency_code, SUM(o.total_amount - " + PAID_BACK
                        + ") AS amount FROM orders.customer_order o WHERE o.status_code <> 'CANCELLED' AND" + among + " GROUP BY 1, 2 ORDER BY 3 DESC", money, customers.toArray())
                .stream().collect(Collectors.groupingBy(Spent::customer, Collectors.mapping(Spent::total, Collectors.toList())));
        RowMapper<CustomerSummaryResponse> row = (rs, rowNum) -> new CustomerSummaryResponse(rs.getString("customer_user_reference_id"), rs.getString("customer_login"),
                rs.getString("recipient_name"), new AddressResponse(rs.getString("recipient_name"), rs.getString("phone"), rs.getString("address_line1"), rs.getString("address_line2"),
                rs.getString("city"), rs.getString("state"), rs.getString("postal_code"), rs.getString("country_code")),
                rs.getLong("orders"), rs.getLong("cancelled"), rs.getLong("returns"), spent.getOrDefault(rs.getString("customer_user_reference_id"), List.of()),
                rs.getTimestamp("first_at").toInstant(), rs.getTimestamp("last_at").toInstant());
        return jdbcQueryExecutor.queryForList("SELECT latest.*, t.orders, t.cancelled, t.first_at, t.last_at, t.returns FROM (SELECT o.customer_user_reference_id AS customer, MAX(o.id) AS last_id, "
                + "COUNT(*) FILTER (WHERE o.status_code <> 'CANCELLED' AND NOT o.exchange) AS orders, COUNT(*) FILTER (WHERE o.status_code = 'CANCELLED') AS cancelled, "
                + "MIN(o.created_at) AS first_at, MAX(o.created_at) AS last_at, "
                + "SUM((SELECT COUNT(*) FROM orders.return_request r WHERE r.order_id = o.id AND r.status_code <> 'CANCELLED')) AS returns "
                + "FROM orders.customer_order o WHERE" + among + " GROUP BY 1) t JOIN orders.customer_order latest ON latest.id = t.last_id", row, customers.toArray());
    }

    @Override
    public List<String> findBestCustomers(String query, int count) {
        boolean all = query == null || query.isBlank();
        // Phone numbers are typed with and without spaces.
        String pattern = all ? "%" : "%" + query.replaceAll("\\s", "").replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        RowMapper<String> row = (rs, rowNum) -> rs.getString("customer");
        // Currencies cannot be compared, so the number of orders decides first.
        return jdbcQueryExecutor.queryForList("SELECT o.customer_user_reference_id AS customer FROM orders.customer_order o WHERE NOT o.exchange " + (all ? "AND o.status_code <> 'CANCELLED' " : "")
                + "AND (REPLACE(o.recipient_name, ' ', '') ILIKE ? OR REPLACE(o.phone, ' ', '') ILIKE ? OR o.customer_login ILIKE ?) "
                + "GROUP BY 1 ORDER BY COUNT(*) DESC, SUM(o.total_amount) DESC LIMIT ?", row, pattern, pattern, pattern, count);
    }

    private static void limitTo(Collection<String> sellers, StringBuilder sql, List<Object> params) {
        if (sellers == null) {
            return;
        }
        if (sellers.isEmpty()) {
            sql.append(" AND FALSE");
            return;
        }
        sql.append(" AND o.seller_party_reference_id IN (").append(marks(sellers)).append(")");
        params.addAll(sellers);
    }

    private static String marks(Collection<?> values) {
        return String.join(", ", Collections.nCopies(values.size(), "?"));
    }
}
