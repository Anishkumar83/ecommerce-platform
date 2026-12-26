package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.request.ShopSearchRequest;
import com.ecommerce.platform.product.dto.response.DailyStockChange;
import com.ecommerce.platform.product.dto.response.NamedCount;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;
import com.ecommerce.platform.product.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class ProductRepositoryImpl implements ProductRepository {

    private static final String SELECT = "SELECT p.*, c.reference_id AS category_reference_id, c.name AS category_name "
            + "FROM product.product p JOIN product.category c ON c.id = p.category_id WHERE 1=1";
    private static final String IS_LOW = "p.stock_quantity > 0 AND p.stock_quantity <= p.low_stock_threshold";

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    private static final RowMapper<Product> ROW_MAPPER = (rs, rowNum) -> Product.builder()
            .id(rs.getLong("id"))
            .referenceId(rs.getString("reference_id"))
            .sellerPartyReferenceId(rs.getString("seller_party_reference_id"))
            .sellerName(rs.getString("seller_name"))
            .categoryId(rs.getLong("category_id"))
            .categoryReferenceId(rs.getString("category_reference_id"))
            .categoryName(rs.getString("category_name"))
            .sku(rs.getString("sku"))
            .name(rs.getString("name"))
            .description(rs.getString("description"))
            .price(rs.getBigDecimal("price"))
            .currencyCode(rs.getString("currency_code"))
            .stockQuantity(rs.getInt("stock_quantity"))
            .lowStockThreshold(rs.getInt("low_stock_threshold"))
            .statusCode(rs.getString("status_code"))
            .activeCode(rs.getString("active_code"))
            .version(rs.getLong("version"))
            .createdAt(rs.getTimestamp("created_at").toInstant())
            .updatedAt(rs.getTimestamp("updated_at").toInstant())
            .createdBy(rs.getString("created_by"))
            .updatedBy(rs.getString("updated_by"))
            .build();

    @Override
    public Product save(Product p) {
        jdbcUpdateExecutor.update("INSERT INTO product.product (reference_id, seller_party_reference_id, seller_name, category_id, sku, name, description, "
                        + "price, currency_code, low_stock_threshold, status_code, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                p.getReferenceId(), p.getSellerPartyReferenceId(), p.getSellerName(), p.getCategoryId(), p.getSku(), p.getName(), p.getDescription(),
                p.getPrice(), p.getCurrencyCode(), p.getLowStockThreshold(), p.getStatusCode(), p.getCreatedBy(), p.getUpdatedBy());
        return findByReferenceId(p.getReferenceId()).orElseThrow();
    }

    @Override
    public void update(Product p) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE product.product SET seller_name = ?, category_id = ?, sku = ?, name = ?, description = ?, price = ?, currency_code = ?, "
                        + "low_stock_threshold = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                p.getSellerName(), p.getCategoryId(), p.getSku(), p.getName(), p.getDescription(), p.getPrice(), p.getCurrencyCode(),
                p.getLowStockThreshold(), p.getUpdatedBy(), p.getId(), p.getVersion()), "product", p.getId());
    }

    @Override
    public void updateStatus(Long id, String statusCode, String updatedBy, Long expectedVersion) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE product.product SET status_code = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                statusCode, updatedBy, id, expectedVersion), "product", id);
    }

    @Override
    public Optional<Product> findByReferenceId(String referenceId) {
        return jdbcQueryExecutor.queryForOptional(SELECT + " AND p.reference_id = ?", ROW_MAPPER, referenceId);
    }

    @Override
    public boolean skuTaken(String sellerPartyReferenceId, String sku, Long exceptId) {
        return !jdbcQueryExecutor.queryForList(SELECT + " AND p.seller_party_reference_id = ? AND UPPER(p.sku) = UPPER(?) AND p.id <> ?",
                ROW_MAPPER, sellerPartyReferenceId, sku, exceptId == null ? -1L : exceptId).isEmpty();
    }

    @Override
    public PageResult<Product> search(ProductSearchRequest request, Collection<String> sellers) {
        StringBuilder sql = new StringBuilder(SELECT);
        List<Object> params = new ArrayList<>();
        limitTo(sellers, sql, params);
        if (hasText(request.getQuery())) {
            String pattern = "%" + request.getQuery().trim() + "%";
            sql.append(" AND (p.name ILIKE ? OR p.sku ILIKE ? OR p.seller_name ILIKE ? OR p.reference_id ILIKE ?)");
            params.addAll(Collections.nCopies(4, pattern));
        }
        if (hasText(request.getCategoryReferenceId())) {
            sql.append(" AND c.reference_id = ?");
            params.add(request.getCategoryReferenceId());
        }
        if (hasText(request.getSellerPartyReferenceId())) {
            sql.append(" AND p.seller_party_reference_id = ?");
            params.add(request.getSellerPartyReferenceId());
        }
        if (hasText(request.getStatusCode())) {
            sql.append(" AND p.status_code = ?");
            params.add(request.getStatusCode());
        } else {
            sql.append(" AND p.status_code <> 'ARCHIVED'");
        }
        if ("LOW".equals(request.getStock())) {
            sql.append(" AND ").append(IS_LOW);
        } else if ("OUT".equals(request.getStock())) {
            sql.append(" AND p.stock_quantity = 0");
        }
        sql.append(" ORDER BY p.id DESC");
        return paginationExecutor.paginate(sql.toString(), PageRequest.of(request.getPage(), request.getSize()), ROW_MAPPER, params.toArray());
    }

    @Override
    public boolean adjustStock(Long productId, int change, String updatedBy) {
        return jdbcUpdateExecutor.update("UPDATE product.product SET stock_quantity = stock_quantity + ?, updated_by = ?, "
                        + "updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND stock_quantity + ? >= 0",
                change, updatedBy, productId, change) == 1;
    }

    @Override
    public void addMovement(Long productId, String referenceId, int change, String reasonCode, String note, String createdBy) {
        addMovement(productId, referenceId, change, reasonCode, note, createdBy, null);
    }

    @Override
    public void addMovement(Long productId, String referenceId, int change, String reasonCode, String note, String createdBy, String sourceReference) {
        // Reads the quantity back under the row lock the update took in the same transaction.
        jdbcUpdateExecutor.update("INSERT INTO product.stock_movement (reference_id, product_id, quantity_change, quantity_after, reason_code, note, created_by, source_reference) "
                + "SELECT ?, id, ?, stock_quantity, ?, ?, ?, ? FROM product.product WHERE id = ?", referenceId, change, reasonCode, note, createdBy, sourceReference, productId);
    }

    @Override
    public Map<Long, Integer> lockUnitsTakenBy(String sourceReference) {
        RowMapper<Long> id = (rs, rowNum) -> rs.getLong("id");
        jdbcQueryExecutor.queryForList("SELECT id FROM product.product WHERE id IN (SELECT product_id FROM product.stock_movement WHERE source_reference = ?) "
                + "ORDER BY id FOR UPDATE", id, sourceReference);
        RowMapper<long[]> taken = (rs, rowNum) -> new long[]{rs.getLong("product_id"), rs.getLong("taken")};
        return jdbcQueryExecutor.queryForList("SELECT product_id, -SUM(quantity_change) AS taken FROM product.stock_movement WHERE source_reference = ? "
                        + "GROUP BY product_id HAVING SUM(quantity_change) < 0", taken, sourceReference)
                .stream().collect(Collectors.toMap(r -> r[0], r -> (int) r[1]));
    }

    @Override
    public String findReferenceId(Long productId) {
        RowMapper<String> reference = (rs, rowNum) -> rs.getString("reference_id");
        return jdbcQueryExecutor.queryForOptional("SELECT reference_id FROM product.product WHERE id = ?", reference, productId).orElseThrow();
    }

    @Override
    public PageResult<Product> searchShop(ShopSearchRequest request, Collection<String> sellers) {
        StringBuilder sql = new StringBuilder(SELECT).append(" AND p.status_code = 'ACTIVE'");
        List<Object> params = new ArrayList<>();
        limitTo(sellers, sql, params);
        if (hasText(request.getQuery())) {
            // Every word has to appear somewhere, in any order.
            for (String word : request.getQuery().trim().split("\\s+")) {
                sql.append(" AND (p.name ILIKE ? OR p.description ILIKE ? OR c.name ILIKE ? OR p.seller_name ILIKE ?)");
                params.addAll(Collections.nCopies(4, "%" + word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"));
            }
        }
        if (hasText(request.getCategoryReferenceId())) {
            sql.append(" AND c.reference_id = ?");
            params.add(request.getCategoryReferenceId());
        }
        if (Boolean.TRUE.equals(request.getInStockOnly())) {
            sql.append(" AND p.stock_quantity > 0");
        }
        sql.append(switch (request.getSort() == null ? "" : request.getSort()) {
            case "PRICE_LOW" -> " ORDER BY p.price, p.id DESC";
            case "PRICE_HIGH" -> " ORDER BY p.price DESC, p.id DESC";
            default -> " ORDER BY p.id DESC";
        });
        return paginationExecutor.paginate(sql.toString(), PageRequest.of(request.getPage(), request.getSize()), ROW_MAPPER, params.toArray());
    }

    @Override
    public List<Product> findOnSale(Collection<String> referenceIds, Collection<String> sellers) {
        if (referenceIds.isEmpty()) {
            return List.of();
        }
        StringBuilder sql = new StringBuilder(SELECT).append(" AND p.status_code = 'ACTIVE'");
        List<Object> params = new ArrayList<>();
        limitTo(sellers, sql, params);
        sql.append(" AND p.reference_id IN (").append(String.join(", ", Collections.nCopies(referenceIds.size(), "?"))).append(") ORDER BY p.id");
        params.addAll(referenceIds);
        return jdbcQueryExecutor.queryForList(sql.toString(), ROW_MAPPER, params.toArray());
    }

    @Override
    public List<NamedCount> findShopCategories(Collection<String> sellers) {
        StringBuilder sql = new StringBuilder("SELECT c.reference_id, c.name, COUNT(*) AS n FROM product.product p "
                + "JOIN product.category c ON c.id = p.category_id WHERE p.status_code = 'ACTIVE'");
        List<Object> params = new ArrayList<>();
        limitTo(sellers, sql, params);
        RowMapper<NamedCount> named = (rs, rowNum) -> new NamedCount(rs.getString("reference_id"), rs.getString("name"), rs.getLong("n"));
        return jdbcQueryExecutor.queryForList(sql + " GROUP BY c.reference_id, c.name, c.sort_order ORDER BY c.sort_order, c.name", named, params.toArray());
    }

    @Override
    public PageResult<StockMovementResponse> findMovements(Long productId, int page, int size) {
        RowMapper<StockMovementResponse> row = (rs, rowNum) -> new StockMovementResponse(rs.getString("reference_id"), rs.getInt("quantity_change"),
                rs.getInt("quantity_after"), rs.getString("reason_code"), rs.getString("note"), rs.getTimestamp("created_at").toInstant(), rs.getString("created_by"));
        return paginationExecutor.paginate("SELECT * FROM product.stock_movement WHERE product_id = ? ORDER BY id DESC", PageRequest.of(page, size), row, productId);
    }

    @Override
    public ProductStatsResponse stats(Collection<String> sellers) {
        StringBuilder limit = new StringBuilder();
        List<Object> params = new ArrayList<>();
        limitTo(sellers, limit, params);
        Object[] args = params.toArray();

        RowMapper<NamedCount> named = (rs, rowNum) -> new NamedCount(rs.getString("reference_id"), rs.getString("name"), rs.getLong("n"));
        List<NamedCount> categories = jdbcQueryExecutor.queryForList("SELECT c.reference_id, c.name, COUNT(*) AS n FROM product.product p "
                + "JOIN product.category c ON c.id = p.category_id WHERE p.status_code <> 'ARCHIVED'" + limit
                + " GROUP BY c.reference_id, c.name ORDER BY n DESC, c.name", named, args);

        RowMapper<DailyStockChange> daily = (rs, rowNum) -> new DailyStockChange(rs.getDate("day").toLocalDate(), rs.getLong("stock_in"), rs.getLong("stock_out"));
        List<DailyStockChange> days = jdbcQueryExecutor.queryForList("SELECT d.day::date AS day, "
                + "COALESCE(SUM(m.quantity_change) FILTER (WHERE m.quantity_change > 0), 0) AS stock_in, "
                + "COALESCE(-SUM(m.quantity_change) FILTER (WHERE m.quantity_change < 0), 0) AS stock_out "
                + "FROM generate_series(CURRENT_DATE - 29, CURRENT_DATE, INTERVAL '1 day') AS d(day) "
                + "LEFT JOIN (SELECT sm.created_at, sm.quantity_change FROM product.stock_movement sm JOIN product.product p ON p.id = sm.product_id WHERE 1=1" + limit + ") m "
                + "ON m.created_at >= d.day AND m.created_at < d.day + INTERVAL '1 day' GROUP BY d.day ORDER BY d.day", daily, args);

        RowMapper<ProductStatsResponse> totals = (rs, rowNum) -> new ProductStatsResponse(rs.getLong("total"), rs.getLong("active"), rs.getLong("draft"),
                rs.getLong("archived"), rs.getLong("low"), rs.getLong("out_of_stock"), rs.getLong("units"), categories, days);
        return jdbcQueryExecutor.queryForOptional("SELECT COUNT(*) AS total, "
                + "COUNT(*) FILTER (WHERE p.status_code = 'ACTIVE') AS active, "
                + "COUNT(*) FILTER (WHERE p.status_code = 'DRAFT') AS draft, "
                + "COUNT(*) FILTER (WHERE p.status_code = 'ARCHIVED') AS archived, "
                + "COUNT(*) FILTER (WHERE p.status_code <> 'ARCHIVED' AND " + IS_LOW + ") AS low, "
                + "COUNT(*) FILTER (WHERE p.status_code <> 'ARCHIVED' AND p.stock_quantity = 0) AS out_of_stock, "
                + "COALESCE(SUM(p.stock_quantity) FILTER (WHERE p.status_code <> 'ARCHIVED'), 0) AS units "
                + "FROM product.product p WHERE 1=1" + limit, totals, args).orElseThrow();
    }

    private static void limitTo(Collection<String> sellers, StringBuilder sql, List<Object> params) {
        if (sellers == null) {
            return;
        }
        if (sellers.isEmpty()) {
            sql.append(" AND FALSE");
            return;
        }
        sql.append(" AND p.seller_party_reference_id IN (").append(String.join(", ", Collections.nCopies(sellers.size(), "?"))).append(")");
        params.addAll(sellers);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
