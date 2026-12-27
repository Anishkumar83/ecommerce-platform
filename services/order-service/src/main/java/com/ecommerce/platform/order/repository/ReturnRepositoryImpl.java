package com.ecommerce.platform.order.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.order.domain.ReturnRequest;
import com.ecommerce.platform.order.dto.request.CreateReturnRequest;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.response.OrderEventResponse;
import com.ecommerce.platform.order.dto.response.ReturnResponse;
import com.ecommerce.platform.order.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class ReturnRepositoryImpl implements ReturnRepository {

    private static final String SELECT = "SELECT r.*, o.reference_id AS order_reference_id, o.customer_user_reference_id, o.recipient_name, o.seller_party_reference_id, "
            + "o.seller_name, o.currency_code, n.reference_id AS replacement_reference_id FROM orders.return_request r JOIN orders.customer_order o ON o.id = r.order_id "
            + "LEFT JOIN orders.customer_order n ON n.id = r.replacement_order_id WHERE 1=1";

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    private record LineOfReturn(Long returnId, ReturnResponse.Line line) {
    }

    private static final RowMapper<ReturnRequest> ROW_MAPPER = (rs, rowNum) -> ReturnRequest.builder()
            .id(rs.getLong("id"))
            .referenceId(rs.getString("reference_id"))
            .orderId(rs.getLong("order_id"))
            .orderReferenceId(rs.getString("order_reference_id"))
            .customerUserReferenceId(rs.getString("customer_user_reference_id"))
            .customerName(rs.getString("recipient_name"))
            .sellerPartyReferenceId(rs.getString("seller_party_reference_id"))
            .sellerName(rs.getString("seller_name"))
            .currencyCode(rs.getString("currency_code"))
            .kindCode(rs.getString("kind_code"))
            .reasonCode(rs.getString("reason_code"))
            .note(rs.getString("note"))
            .statusCode(rs.getString("status_code"))
            .refundAmount(rs.getBigDecimal("refund_amount"))
            .replacementOrderReferenceId(rs.getString("replacement_reference_id"))
            .version(rs.getLong("version"))
            .createdAt(rs.getTimestamp("created_at").toInstant())
            .updatedAt(rs.getTimestamp("updated_at").toInstant())
            .build();

    @Override
    public void lockOrder(Long orderId) {
        RowMapper<Long> id = (rs, rowNum) -> rs.getLong("id");
        jdbcQueryExecutor.queryForList("SELECT id FROM orders.customer_order WHERE id = ? FOR UPDATE", id, orderId);
    }

    @Override
    public void save(ReturnRequest r, List<CreateReturnRequest.Line> lines, String user) {
        jdbcUpdateExecutor.update("INSERT INTO orders.return_request (reference_id, order_id, kind_code, reason_code, note, refund_amount, created_by, updated_by) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)", r.getReferenceId(), r.getOrderId(), r.getKindCode(), r.getReasonCode(), r.getNote(), r.getRefundAmount(), user, user);
        for (CreateReturnRequest.Line line : lines) {
            jdbcUpdateExecutor.update("INSERT INTO orders.return_line (return_id, order_line_id, quantity, new_size_code) "
                            + "SELECT r.id, l.id, ?, ? FROM orders.return_request r JOIN orders.order_line l ON l.order_id = r.order_id "
                            + "WHERE r.reference_id = ? AND l.product_reference_id = ? AND l.size_code IS NOT DISTINCT FROM ?::varchar",
                    line.quantity(), line.newSizeCode(), r.getReferenceId(), line.productReferenceId(), line.sizeCode());
        }
    }

    @Override
    public Optional<ReturnRequest> findByReferenceId(String referenceId) {
        return jdbcQueryExecutor.queryForOptional(SELECT + " AND r.reference_id = ?", ROW_MAPPER, referenceId);
    }

    @Override
    public List<ReturnRequest> findByOrder(Long orderId) {
        return jdbcQueryExecutor.queryForList(SELECT + " AND r.order_id = ? ORDER BY r.id DESC", ROW_MAPPER, orderId);
    }

    @Override
    public PageResult<ReturnRequest> search(OrderSearchRequest request, Collection<String> sellers) {
        StringBuilder sql = new StringBuilder(SELECT);
        List<Object> params = new ArrayList<>();
        if (sellers != null) {
            if (sellers.isEmpty()) {
                sql.append(" AND FALSE");
            } else {
                sql.append(" AND o.seller_party_reference_id IN (").append(marks(sellers)).append(")");
                params.addAll(sellers);
            }
        }
        if (request.getQuery() != null && !request.getQuery().isBlank()) {
            sql.append(" AND (r.reference_id ILIKE ? OR o.reference_id ILIKE ? OR o.recipient_name ILIKE ? OR o.customer_login ILIKE ? OR o.seller_name ILIKE ?)");
            params.addAll(Collections.nCopies(5, "%" + request.getQuery().trim() + "%"));
        }
        if (request.getStatusCode() != null && !request.getStatusCode().isBlank()) {
            sql.append(" AND r.status_code = ?");
            params.add(request.getStatusCode());
        }
        if (request.getCustomerUserReferenceId() != null && !request.getCustomerUserReferenceId().isBlank()) {
            sql.append(" AND o.customer_user_reference_id = ?");
            params.add(request.getCustomerUserReferenceId());
        }
        return paginationExecutor.paginate(sql + " ORDER BY r.id DESC", PageRequest.of(request.getPage(), request.getSize()), ROW_MAPPER, params.toArray());
    }

    @Override
    public Map<Long, List<ReturnResponse.Line>> findLines(Collection<Long> returnIds) {
        if (returnIds.isEmpty()) {
            return Map.of();
        }
        RowMapper<LineOfReturn> row = (rs, rowNum) -> new LineOfReturn(rs.getLong("return_id"), new ReturnResponse.Line(rs.getString("product_reference_id"),
                rs.getString("product_name"), rs.getString("sku"), rs.getString("image_reference_id"), rs.getBigDecimal("unit_price"), rs.getInt("quantity"),
                rs.getString("size_code"), rs.getString("new_size_code")));
        return jdbcQueryExecutor.queryForList("SELECT rl.return_id, rl.quantity, rl.new_size_code, l.product_reference_id, l.product_name, l.sku, l.image_reference_id, l.unit_price, l.size_code "
                        + "FROM orders.return_line rl JOIN orders.order_line l ON l.id = rl.order_line_id WHERE rl.return_id IN (" + marks(returnIds) + ") ORDER BY l.id", row, returnIds.toArray())
                .stream().collect(Collectors.groupingBy(LineOfReturn::returnId, Collectors.mapping(LineOfReturn::line, Collectors.toList())));
    }

    @Override
    public List<OrderEventResponse> findEvents(Long returnId) {
        RowMapper<OrderEventResponse> row = (rs, rowNum) -> new OrderEventResponse(rs.getString("status_code"), rs.getString("note"),
                rs.getTimestamp("created_at").toInstant(), rs.getString("created_by"));
        return jdbcQueryExecutor.queryForList("SELECT * FROM orders.return_event WHERE return_id = ? ORDER BY id", row, returnId);
    }

    @Override
    public void updateStatus(ReturnRequest r, String statusCode, String user, Long expectedVersion) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update("UPDATE orders.return_request SET status_code = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP, "
                + "version = version + 1 WHERE id = ? AND version = ?", statusCode, user, r.getId(), expectedVersion), "return", r.getId());
    }

    @Override
    public void addEvent(Long returnId, String statusCode, String note, String user) {
        jdbcUpdateExecutor.update("INSERT INTO orders.return_event (return_id, status_code, note, created_by) VALUES (?, ?, ?, ?)", returnId, statusCode, note, user);
    }

    @Override
    public void markHeld(ReturnRequest r, String user, Long expectedVersion) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update("UPDATE orders.return_request SET stock_held = TRUE, updated_by = ?, updated_at = CURRENT_TIMESTAMP, "
                + "version = version + 1 WHERE id = ? AND version = ? AND NOT stock_held", user, r.getId(), expectedVersion), "return", r.getId());
    }

    @Override
    public void clearHeld(Long id) {
        jdbcUpdateExecutor.update("UPDATE orders.return_request SET stock_held = FALSE WHERE id = ?", id);
    }

    @Override
    public void setReplacement(Long id, Long orderId) {
        jdbcUpdateExecutor.update("UPDATE orders.return_request SET replacement_order_id = ?, stock_held = FALSE WHERE id = ?", orderId, id);
    }

    @Override
    public void markRestock(Long id) {
        jdbcUpdateExecutor.update("UPDATE orders.return_request SET restock_pending = TRUE WHERE id = ?", id);
    }

    @Override
    public void clearRestock(Long id) {
        jdbcUpdateExecutor.update("UPDATE orders.return_request SET restock_pending = FALSE WHERE id = ?", id);
    }

    @Override
    public List<ReturnRequest> findHeldForNothing(Instant before) {
        return jdbcQueryExecutor.queryForList(SELECT + " AND r.stock_held AND (r.status_code IN ('REJECTED', 'CANCELLED') OR (r.status_code = 'REQUESTED' AND r.updated_at < ?)) "
                + "ORDER BY r.id LIMIT 50", ROW_MAPPER, Timestamp.from(before));
    }

    @Override
    public List<ReturnRequest> findToRestock() {
        return jdbcQueryExecutor.queryForList(SELECT + " AND r.restock_pending ORDER BY r.id LIMIT 50", ROW_MAPPER);
    }

    private static String marks(Collection<?> values) {
        return String.join(", ", Collections.nCopies(values.size(), "?"));
    }
}
