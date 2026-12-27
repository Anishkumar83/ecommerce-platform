package com.ecommerce.platform.order.repository;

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
                        + "address_line1, address_line2, city, state, postal_code, country_code, created_by, updated_by) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                o.getReferenceId(), o.getCheckoutId(), o.getCustomerUserReferenceId(), o.getCustomerLogin(),
                o.getSellerPartyReferenceId(), o.getSellerName(), o.getCurrencyCode(), o.getTotalAmount(), o.getPaymentMethod(), o.getStatusCode(),
                o.getRecipientName(), o.getPhone(), o.getAddressLine1(), o.getAddressLine2(), o.getCity(), o.getState(), o.getPostalCode(),
                o.getCountryCode(), o.getUpdatedBy(), o.getUpdatedBy());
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
        sql.append(" ORDER BY o.id DESC");
        return paginationExecutor.paginate(sql.toString(), PageRequest.of(request.getPage(), request.getSize()), ORDER, params.toArray());
    }

    @Override
    public Map<Long, List<OrderLineResponse>> findLines(Collection<Long> orderIds) {
        if (orderIds.isEmpty()) {
            return Map.of();
        }
        RowMapper<LineOfOrder> row = (rs, rowNum) -> new LineOfOrder(rs.getLong("order_id"), new OrderLineResponse(rs.getString("product_reference_id"),
                rs.getString("product_name"), rs.getString("sku"), rs.getString("image_reference_id"), rs.getBigDecimal("unit_price"), rs.getInt("quantity"), rs.getString("size_code")));
        return jdbcQueryExecutor.queryForList("SELECT * FROM orders.order_line WHERE order_id IN (" + marks(orderIds) + ") ORDER BY id", row, orderIds.toArray())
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
        List<CurrencyTotal> sales = jdbcQueryExecutor.queryForList("SELECT o.currency_code, SUM(o.total_amount) AS amount FROM orders.customer_order o WHERE 1=1"
                + RECENT + limit + " GROUP BY o.currency_code ORDER BY amount DESC", total, args);

        RowMapper<TopProduct> top = (rs, rowNum) -> new TopProduct(rs.getString("product_reference_id"), rs.getString("name"), rs.getLong("units"));
        List<TopProduct> topProducts = jdbcQueryExecutor.queryForList("SELECT l.product_reference_id, MAX(l.product_name) AS name, SUM(l.quantity) AS units "
                + "FROM orders.order_line l JOIN orders.customer_order o ON o.id = l.order_id WHERE 1=1" + RECENT + limit
                + " GROUP BY l.product_reference_id ORDER BY units DESC, name LIMIT 6", top, args);
        return new OrderStatsResponse(byStatus, daily, sales, topProducts);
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
