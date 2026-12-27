package com.ecommerce.platform.product.repository;

import java.sql.Timestamp;
import java.util.function.Function;
import com.ecommerce.platform.product.dto.response.ProductSizeResponse;
import com.ecommerce.platform.product.constants.SizeScale;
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
import com.ecommerce.platform.product.dto.response.ShopCategoryResponse;
import com.ecommerce.platform.product.dto.response.ShopFiltersResponse;
import com.ecommerce.platform.product.dto.response.ShopFiltersResponse.Filter;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;
import com.ecommerce.platform.product.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Setter
@NoArgsConstructor
public class ProductRepositoryImpl implements ProductRepository {

    private static final String FROM = " FROM product.product p JOIN product.category c ON c.id = p.category_id "
            + "LEFT JOIN product.category parent ON parent.id = c.parent_id WHERE 1=1";
    private static final String SELECT = "SELECT p.*, c.reference_id AS category_reference_id, c.name AS category_name, "
            + "parent.reference_id AS parent_category_reference_id, parent.name AS parent_category_name" + FROM;
    private static final String IS_LOW = "p.stock_quantity > 0 AND p.stock_quantity <= p.low_stock_threshold";

    private static final String ON_DEAL = "(p.deal_price IS NOT NULL AND p.deal_starts_at <= CURRENT_TIMESTAMP AND p.deal_ends_at > CURRENT_TIMESTAMP)";
    /** The same as Product.getCurrentPrice. */
    private static final String CURRENT_PRICE = "(CASE WHEN " + ON_DEAL + " THEN p.deal_price ELSE p.price END)";
    /** Units that customers bought and kept in the last 30 days. */
    private static final String SOLD_LATELY = "(SELECT COALESCE(-SUM(m.quantity_change), 0) FROM product.stock_movement m WHERE m.product_id = p.id "
            + "AND m.source_reference IS NOT NULL AND m.created_at > CURRENT_TIMESTAMP - INTERVAL '30 days')";
    private static final String ATTRIBUTE = "ATTRIBUTE";
    private static final String AUDIENCE = "AUDIENCE";
    private static final String SIZE = "SIZE";
    private static final Map<String, String> AUDIENCES = Map.of("WOMEN", "Women", "MEN", "Men", "UNISEX", "Unisex");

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
            .parentCategoryReferenceId(rs.getString("parent_category_reference_id"))
            .parentCategoryName(rs.getString("parent_category_name"))
            .audienceCode(rs.getString("audience_code"))
            .sku(rs.getString("sku"))
            .name(rs.getString("name"))
            .description(rs.getString("description"))
            .price(rs.getBigDecimal("price"))
            .currencyCode(rs.getString("currency_code"))
            .dealPrice(rs.getBigDecimal("deal_price"))
            .dealStartsAt(rs.getTimestamp("deal_starts_at") == null ? null : rs.getTimestamp("deal_starts_at").toInstant())
            .dealEndsAt(rs.getTimestamp("deal_ends_at") == null ? null : rs.getTimestamp("deal_ends_at").toInstant())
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
                        + "price, currency_code, low_stock_threshold, status_code, created_by, updated_by, audience_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                p.getReferenceId(), p.getSellerPartyReferenceId(), p.getSellerName(), p.getCategoryId(), p.getSku(), p.getName(), p.getDescription(),
                p.getPrice(), p.getCurrencyCode(), p.getLowStockThreshold(), p.getStatusCode(), p.getCreatedBy(), p.getUpdatedBy(), p.getAudienceCode());
        return findByReferenceId(p.getReferenceId()).orElseThrow();
    }

    @Override
    public void update(Product p) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE product.product SET seller_name = ?, category_id = ?, sku = ?, name = ?, description = ?, price = ?, currency_code = ?, "
                        + "low_stock_threshold = ?, audience_code = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                p.getSellerName(), p.getCategoryId(), p.getSku(), p.getName(), p.getDescription(), p.getPrice(), p.getCurrencyCode(),
                p.getLowStockThreshold(), p.getAudienceCode(), p.getUpdatedBy(), p.getId(), p.getVersion()), "product", p.getId());
    }

    @Override
    public void updateStatus(Long id, String statusCode, String updatedBy, Long expectedVersion) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE product.product SET status_code = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                statusCode, updatedBy, id, expectedVersion), "product", id);
    }

    @Override
    public void updateDeal(Product p, String updatedBy, Long expectedVersion) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update("UPDATE product.product SET deal_price = ?, deal_starts_at = ?, deal_ends_at = ?, updated_by = ?, "
                        + "updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                p.getDealPrice(), p.getDealStartsAt() == null ? null : Timestamp.from(p.getDealStartsAt()), p.getDealEndsAt() == null ? null : Timestamp.from(p.getDealEndsAt()),
                updatedBy, p.getId(), expectedVersion), "product", p.getId());
    }

    @Override
    public List<Product> findDeals() {
        return jdbcQueryExecutor.queryForList(SELECT + " AND p.deal_price IS NOT NULL ORDER BY p.deal_ends_at < CURRENT_TIMESTAMP, p.deal_ends_at, p.id LIMIT 200", ROW_MAPPER);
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
        addCategory(request.getCategoryReferenceId(), sql, params);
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
    public boolean adjustStock(Long productId, String sizeCode, int change, String updatedBy) {
        // The product row comes first: it is the lock that every change of its sizes waits for.
        boolean fits = jdbcUpdateExecutor.update("UPDATE product.product SET stock_quantity = stock_quantity + ?, updated_by = ?, "
                        + "updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND stock_quantity + ? >= 0",
                change, updatedBy, productId, change) == 1;
        return fits && (sizeCode == null || jdbcUpdateExecutor.update("UPDATE product.product_size SET stock_quantity = stock_quantity + ? "
                + "WHERE product_id = ? AND size_code = ? AND stock_quantity + ? >= 0", change, productId, sizeCode, change) == 1);
    }

    @Override
    public void addMovement(Long productId, String sizeCode, String referenceId, int change, String reasonCode, String note, String createdBy, String sourceReference) {
        // Reads the quantity back under the row lock the update took in the same transaction.
        jdbcUpdateExecutor.update("INSERT INTO product.stock_movement (reference_id, product_id, size_code, quantity_change, quantity_after, reason_code, note, created_by, source_reference) "
                + "SELECT ?, id, ?, ?, stock_quantity, ?, ?, ?, ? FROM product.product WHERE id = ?", referenceId, sizeCode, change, reasonCode, note, createdBy, sourceReference, productId);
    }

    @Override
    public void addEvent(Long productId, String eventCode, String detail, String createdBy) {
        jdbcUpdateExecutor.update("INSERT INTO product.product_event (product_id, event_code, detail, created_by) VALUES (?, ?, ?, ?)", productId, eventCode, detail, createdBy);
    }

    @Override
    public List<TakenUnits> lockUnitsTakenBy(String sourceReference) {
        RowMapper<Long> id = (rs, rowNum) -> rs.getLong("id");
        jdbcQueryExecutor.queryForList("SELECT id FROM product.product WHERE id IN (SELECT product_id FROM product.stock_movement WHERE source_reference = ?) "
                + "ORDER BY id FOR UPDATE", id, sourceReference);
        RowMapper<TakenUnits> taken = (rs, rowNum) -> new TakenUnits(rs.getLong("product_id"), rs.getString("size_code"), rs.getInt("taken"));
        return jdbcQueryExecutor.queryForList("SELECT product_id, size_code, -SUM(quantity_change) AS taken FROM product.stock_movement WHERE source_reference = ? AND reason_code <> 'RETURNED' "
                + "GROUP BY product_id, size_code HAVING SUM(quantity_change) < 0 ORDER BY product_id, size_code", taken, sourceReference);
    }

    @Override
    public Map<Long, List<ProductSizeResponse>> findSizes(Collection<Long> productIds) {
        if (productIds.isEmpty()) {
            return Map.of();
        }
        RowMapper<Map.Entry<Long, ProductSizeResponse>> row = (rs, rowNum) ->
                Map.entry(rs.getLong("product_id"), new ProductSizeResponse(rs.getString("size_code"), rs.getInt("stock_quantity")));
        return jdbcQueryExecutor.queryForList("SELECT * FROM product.product_size WHERE product_id IN (" + marks(productIds) + ") ORDER BY sort_order", row, productIds.toArray())
                .stream().collect(Collectors.groupingBy(Map.Entry::getKey, Collectors.mapping(Map.Entry::getValue, Collectors.toList())));
    }

    @Override
    public void addSize(Long productId, String sizeCode) {
        jdbcUpdateExecutor.update("INSERT INTO product.product_size (product_id, size_code, sort_order) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", productId, sizeCode, SizeScale.positionOf(sizeCode));
    }

    @Override
    public boolean removeSize(Long productId, String sizeCode) {
        return jdbcUpdateExecutor.update("DELETE FROM product.product_size WHERE product_id = ? AND size_code = ? AND stock_quantity = 0", productId, sizeCode) == 1;
    }

    @Override
    public Map<String, Long> lockByReference(Collection<String> referenceIds) {
        RowMapper<NamedCount> row = (rs, rowNum) -> new NamedCount(rs.getString("reference_id"), null, rs.getLong("id"));
        return jdbcQueryExecutor.queryForList("SELECT id, reference_id FROM product.product WHERE reference_id IN (" + marks(referenceIds) + ") ORDER BY id FOR UPDATE",
                row, referenceIds.toArray()).stream().collect(Collectors.toMap(NamedCount::referenceId, NamedCount::count));
    }

    @Override
    public boolean hasReturned(String sourceReference) {
        RowMapper<Long> row = (rs, rowNum) -> rs.getLong("id");
        return !jdbcQueryExecutor.queryForList("SELECT id FROM product.stock_movement WHERE source_reference = ? AND reason_code = 'RETURNED' LIMIT 1", row, sourceReference).isEmpty();
    }

    @Override
    public String findReferenceId(Long productId) {
        RowMapper<String> reference = (rs, rowNum) -> rs.getString("reference_id");
        return jdbcQueryExecutor.queryForOptional("SELECT reference_id FROM product.product WHERE id = ?", reference, productId).orElseThrow();
    }

    @Override
    public PageResult<Product> searchShop(ShopSearchRequest request, Collection<String> sellers) {
        StringBuilder sql = new StringBuilder(SELECT);
        List<Object> params = new ArrayList<>();
        addShopConditions(request, sellers, findChosenOptions(request), null, sql, params);
        addPriceLimits(request, sql, params);
        sql.append(switch (request.getSort() == null ? "" : request.getSort()) {
            case "PRICE_LOW" -> " ORDER BY " + CURRENT_PRICE + ", p.id DESC";
            case "PRICE_HIGH" -> " ORDER BY " + CURRENT_PRICE + " DESC, p.id DESC";
            case "TRENDING" -> " ORDER BY " + SOLD_LATELY + " DESC, p.id DESC";
            case "DEALS" -> " ORDER BY 1 - " + CURRENT_PRICE + " / p.price DESC, p.id DESC";
            default -> " ORDER BY p.id DESC";
        });
        return paginationExecutor.paginate(sql.toString(), PageRequest.of(request.getPage(), request.getSize()), ROW_MAPPER, params.toArray());
    }

    @Override
    public ShopFiltersResponse findShopFilters(ShopSearchRequest request, Collection<String> sellers) {
        Map<Long, List<Long>> chosen = findChosenOptions(request);
        List<Filter> filters = new ArrayList<>();
        filters.addAll(findAudiences(request, sellers, chosen));
        filters.addAll(findSizeFilter(request, sellers, chosen));
        filters.addAll(findFilters(request, sellers, chosen));
        StringBuilder sql = new StringBuilder("SELECT MIN(" + CURRENT_PRICE + ") AS lowest, MAX(" + CURRENT_PRICE + ") AS highest, MIN(p.currency_code) AS currency, "
                + "COUNT(DISTINCT p.currency_code) AS currencies" + FROM);
        List<Object> params = new ArrayList<>();
        addShopConditions(request, sellers, chosen, null, sql, params);
        RowMapper<ShopFiltersResponse> row = (rs, rowNum) -> rs.getInt("currencies") > 1 ? new ShopFiltersResponse(null, null, null, filters)
                : new ShopFiltersResponse(rs.getBigDecimal("lowest"), rs.getBigDecimal("highest"), rs.getString("currency"), filters);
        return jdbcQueryExecutor.queryForObject(sql.toString(), row, params.toArray());
    }

    private List<Filter> findFilters(ShopSearchRequest request, Collection<String> sellers, Map<Long, List<Long>> chosen) {
        StringBuilder sql = new StringBuilder("SELECT * FROM (SELECT a.id AS attribute_id, a.reference_id AS attribute_reference, a.name AS attribute_name, "
                + "a.sort_order AS attribute_order, o.id, o.reference_id, o.name, o.color_hex, o.sort_order, (SELECT COUNT(*)" + FROM
                + " AND p.id IN (SELECT po.product_id FROM product.product_attribute_option po WHERE po.option_id = o.id)");
        List<Object> params = new ArrayList<>();
        addShopConditions(request, sellers, chosen, ATTRIBUTE, sql, params);
        addPriceLimits(request, sql, params);
        sql.append(") AS n FROM product.attribute a JOIN product.attribute_option o ON o.attribute_id = a.id "
                + "WHERE a.active_code = 'ACTV' AND o.active_code = 'ACTV') f WHERE n > 0");
        List<Long> chosenIds = chosen.values().stream().flatMap(List::stream).toList();
        if (!chosenIds.isEmpty()) {
            sql.append(" OR id IN (").append(marks(chosenIds)).append(")");
            params.addAll(chosenIds);
        }
        sql.append(" ORDER BY attribute_order, LOWER(attribute_name), sort_order, LOWER(name)");
        Map<String, Filter> filters = new LinkedHashMap<>();
        RowMapper<Filter> row = (rs, rowNum) -> new Filter(rs.getString("attribute_reference"), rs.getString("attribute_name"),
                List.of(new ShopFiltersResponse.Option(rs.getString("reference_id"), rs.getString("name"), rs.getString("color_hex"), rs.getLong("n"))));
        jdbcQueryExecutor.queryForList(sql.toString(), row, params.toArray()).forEach(f ->
                filters.computeIfAbsent(f.referenceId(), ref -> new Filter(ref, f.name(), new ArrayList<>())).options().addAll(f.options()));
        return List.copyOf(filters.values());
    }

    /**
     * What decides whether customers find a product, apart from the price. Search and filters both use it, so their numbers agree.
     *
     * @param counting the filter whose own choices are ignored, to count what another option of it would give:
     *                 ATTRIBUTE for attribute a of the surrounding query, AUDIENCE, SIZE, or null for none
     */
    private static void addShopConditions(ShopSearchRequest request, Collection<String> sellers, Map<Long, List<Long>> chosen, String counting,
                                          StringBuilder sql, List<Object> params) {
        sql.append(" AND p.status_code = 'ACTIVE'");
        limitTo(sellers, sql, params);
        if (hasText(request.getQuery())) {
            // Every word has to appear somewhere, in any order.
            for (String word : request.getQuery().trim().split("\\s+")) {
                sql.append(" AND (p.name ILIKE ? OR p.description ILIKE ? OR c.name ILIKE ? OR parent.name ILIKE ? OR p.seller_name ILIKE ? "
                        + "OR EXISTS (SELECT 1 FROM product.product_attribute_option mine JOIN product.attribute_option named ON named.id = mine.option_id "
                        + "WHERE mine.product_id = p.id AND named.name ILIKE ?))");
                params.addAll(Collections.nCopies(6, "%" + word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"));
            }
        }
        addCategory(request.getCategoryReferenceId(), sql, params);
        if (Boolean.TRUE.equals(request.getInStockOnly())) {
            sql.append(" AND p.stock_quantity > 0");
        }
        if (Boolean.TRUE.equals(request.getDealsOnly())) {
            sql.append(" AND ").append(ON_DEAL);
        }
        if (Boolean.TRUE.equals(request.getSoldOnly())) {
            sql.append(" AND ").append(SOLD_LATELY).append(" > 0");
        }
        List<String> audiences = chosenBuiltIn(request, AUDIENCE);
        if (!audiences.isEmpty() && !AUDIENCE.equals(counting)) {
            // Something for everybody is also for women, and for men.
            List<String> suitable = Stream.concat(audiences.stream(), Stream.of("UNISEX")).distinct().toList();
            sql.append(" AND p.audience_code IN (").append(marks(suitable)).append(")");
            params.addAll(suitable);
        }
        List<String> sizes = chosenBuiltIn(request, SIZE);
        if (!sizes.isEmpty() && !SIZE.equals(counting)) {
            sql.append(" AND p.id IN (SELECT product_id FROM product.product_size WHERE stock_quantity > 0 AND size_code IN (").append(marks(sizes)).append("))");
            params.addAll(sizes);
        }
        chosen.forEach((attributeId, optionIds) -> {
            sql.append(" AND (");
            if (ATTRIBUTE.equals(counting)) {
                sql.append("a.id = ? OR ");
                params.add(attributeId);
            }
            sql.append("p.id IN (SELECT product_id FROM product.product_attribute_option WHERE option_id IN (").append(marks(optionIds)).append(")))");
            params.addAll(optionIds);
        });
    }

    /** Audience and size are not attributes, but customers choose them in the same list: AUDIENCE-MEN, SIZE-M. */
    private static List<String> chosenBuiltIn(ShopSearchRequest request, String filter) {
        return request.getOptionReferenceIds() == null ? List.of()
                : request.getOptionReferenceIds().stream().filter(o -> o != null && o.startsWith(filter + "-")).map(o -> o.substring(filter.length() + 1)).toList();
    }

    private List<Filter> findAudiences(ShopSearchRequest request, Collection<String> sellers, Map<Long, List<Long>> chosen) {
        StringBuilder sql = new StringBuilder("SELECT p.audience_code AS code, COUNT(*) AS n" + FROM + " AND p.audience_code IS NOT NULL");
        List<Object> params = new ArrayList<>();
        addShopConditions(request, sellers, chosen, AUDIENCE, sql, params);
        addPriceLimits(request, sql, params);
        RowMapper<NamedCount> row = (rs, rowNum) -> new NamedCount(rs.getString("code"), null, rs.getLong("n"));
        Map<String, Long> counts = jdbcQueryExecutor.queryForList(sql + " GROUP BY p.audience_code", row, params.toArray())
                .stream().collect(Collectors.toMap(NamedCount::referenceId, NamedCount::count));
        List<String> picked = chosenBuiltIn(request, AUDIENCE);
        long unisex = counts.getOrDefault("UNISEX", 0L);
        List<ShopFiltersResponse.Option> options = Stream.of("WOMEN", "MEN", "UNISEX")
                .map(code -> new ShopFiltersResponse.Option(AUDIENCE + "-" + code, AUDIENCES.get(code), null,
                        "UNISEX".equals(code) ? unisex : counts.getOrDefault(code, 0L) + unisex))
                .filter(o -> o.count() > 0 || picked.contains(o.referenceId().substring(AUDIENCE.length() + 1))).toList();
        // With products for one group only, there is nothing to choose.
        return counts.size() < 2 && picked.isEmpty() ? List.of() : List.of(new Filter(AUDIENCE, "Made for", options));
    }

    private List<Filter> findSizeFilter(ShopSearchRequest request, Collection<String> sellers, Map<Long, List<Long>> chosen) {
        StringBuilder sql = new StringBuilder("SELECT s.size_code AS code, COUNT(*) AS n FROM product.product_size s WHERE s.stock_quantity > 0 AND s.product_id IN (SELECT p.id" + FROM);
        List<Object> params = new ArrayList<>();
        addShopConditions(request, sellers, chosen, SIZE, sql, params);
        addPriceLimits(request, sql, params);
        RowMapper<NamedCount> row = (rs, rowNum) -> new NamedCount(rs.getString("code"), null, rs.getLong("n"));
        Map<String, Long> counts = jdbcQueryExecutor.queryForList(sql + ") GROUP BY s.size_code", row, params.toArray())
                .stream().collect(Collectors.toMap(NamedCount::referenceId, NamedCount::count));
        List<String> picked = chosenBuiltIn(request, SIZE);
        List<ShopFiltersResponse.Option> options = Stream.of(SizeScale.values()).flatMap(scale -> scale.sizes().stream()).distinct()
                .filter(code -> counts.containsKey(code) || picked.contains(code))
                .map(code -> new ShopFiltersResponse.Option(SIZE + "-" + code, "ONE".equals(code) ? "One size" : code, null, counts.getOrDefault(code, 0L))).toList();
        return options.isEmpty() ? List.of() : List.of(new Filter(SIZE, "Size", options));
    }

    private static void addPriceLimits(ShopSearchRequest request, StringBuilder sql, List<Object> params) {
        if (request.getMinPrice() != null) {
            sql.append(" AND ").append(CURRENT_PRICE).append(" >= ?");
            params.add(request.getMinPrice());
        }
        if (request.getMaxPrice() != null) {
            sql.append(" AND ").append(CURRENT_PRICE).append(" <= ?");
            params.add(request.getMaxPrice());
        }
    }

    /** Option ids by attribute id. Switched-off options are ignored, because customers could not see or undo them. */
    private Map<Long, List<Long>> findChosenOptions(ShopSearchRequest request) {
        List<String> references = request.getOptionReferenceIds();
        if (references == null || references.isEmpty()) {
            return Map.of();
        }
        RowMapper<long[]> row = (rs, rowNum) -> new long[]{rs.getLong("attribute_id"), rs.getLong("id")};
        return jdbcQueryExecutor.queryForList("SELECT o.attribute_id, o.id FROM product.attribute_option o JOIN product.attribute a ON a.id = o.attribute_id "
                        + "WHERE a.active_code = 'ACTV' AND o.active_code = 'ACTV' AND o.reference_id IN (" + marks(references) + ")", row, references.toArray())
                .stream().collect(Collectors.groupingBy(r -> r[0], Collectors.mapping(r -> r[1], Collectors.toList())));
    }

    @Override
    public List<Product> findOnSale(Collection<String> referenceIds, Collection<String> sellers) {
        if (referenceIds.isEmpty()) {
            return List.of();
        }
        StringBuilder sql = new StringBuilder(SELECT).append(" AND p.status_code = 'ACTIVE'");
        List<Object> params = new ArrayList<>();
        limitTo(sellers, sql, params);
        sql.append(" AND p.reference_id IN (").append(marks(referenceIds)).append(") ORDER BY p.id");
        params.addAll(referenceIds);
        return jdbcQueryExecutor.queryForList(sql.toString(), ROW_MAPPER, params.toArray());
    }

    private record Shelf(NamedCount own, NamedCount top, String topAudience, String audience, long count) {
    }

    @Override
    public List<ShopCategoryResponse> findShopCategories(Collection<String> sellers) {
        StringBuilder sql = new StringBuilder("SELECT c.reference_id, c.name, parent.reference_id AS parent_reference, parent.name AS parent_name, "
                + "COALESCE(parent.audience_code, c.audience_code) AS top_audience, p.audience_code, COUNT(*) AS n" + FROM + " AND p.status_code = 'ACTIVE'");
        List<Object> params = new ArrayList<>();
        limitTo(sellers, sql, params);
        sql.append(" GROUP BY c.id, parent.id, p.audience_code ORDER BY COALESCE(parent.sort_order, c.sort_order), COALESCE(parent.name, c.name), c.sort_order, c.name");
        RowMapper<Shelf> row = (rs, rowNum) -> {
            NamedCount own = new NamedCount(rs.getString("reference_id"), rs.getString("name"), 0);
            String parent = rs.getString("parent_reference");
            NamedCount top = parent == null ? own : new NamedCount(parent, rs.getString("parent_name"), 0);
            return new Shelf(own, top, rs.getString("top_audience"), rs.getString("audience_code"), rs.getLong("n"));
        };
        List<Shelf> shelves = jdbcQueryExecutor.queryForList(sql.toString(), row, params.toArray());
        Map<NamedCount, List<Shelf>> tops = shelves.stream().collect(Collectors.groupingBy(Shelf::top, LinkedHashMap::new, Collectors.toList()));
        return tops.entrySet().stream().map(e -> {
            String topAudience = e.getValue().getFirst().topAudience();
            String audience = "WOMEN".equals(topAudience) || "MEN".equals(topAudience) ? topAudience : null;
            return new ShopCategoryResponse(e.getKey().referenceId(), e.getKey().name(), e.getValue().stream().mapToLong(Shelf::count).sum(),
                    counted(e.getValue().stream().filter(s -> !s.own().equals(s.top())), Shelf::own), audience,
                    audience == null ? List.of() : counted(shelves.stream().filter(s -> !s.top().equals(e.getKey()))
                            .filter(s -> audience.equals(s.audience()) || "UNISEX".equals(s.audience())), Shelf::top));
        }).toList();
    }

    /** Adds the products up by category, in the order they come. */
    private static List<NamedCount> counted(Stream<Shelf> shelves, Function<Shelf, NamedCount> by) {
        return shelves.collect(Collectors.groupingBy(by, LinkedHashMap::new, Collectors.summingLong(Shelf::count))).entrySet().stream()
                .map(e -> new NamedCount(e.getKey().referenceId(), e.getKey().name(), e.getValue())).toList();
    }

    @Override
    public PageResult<StockMovementResponse> findMovements(Long productId, int page, int size) {
        RowMapper<StockMovementResponse> row = (rs, rowNum) -> new StockMovementResponse(rs.getString("reference_id"), rs.getInt("quantity_change"),
                rs.getInt("quantity_after"), rs.getString("reason_code"), rs.getString("note"), rs.getTimestamp("created_at").toInstant(), rs.getString("created_by"), rs.getString("size_code"));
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

    /** A parent category includes its children. */
    private static void addCategory(String referenceId, StringBuilder sql, List<Object> params) {
        if (hasText(referenceId)) {
            sql.append(" AND ? IN (c.reference_id, parent.reference_id)");
            params.add(referenceId);
        }
    }

    private static void limitTo(Collection<String> sellers, StringBuilder sql, List<Object> params) {
        if (sellers == null) {
            return;
        }
        if (sellers.isEmpty()) {
            sql.append(" AND FALSE");
            return;
        }
        sql.append(" AND p.seller_party_reference_id IN (").append(marks(sellers)).append(")");
        params.addAll(sellers);
    }

    private static String marks(Collection<?> values) {
        return String.join(", ", Collections.nCopies(values.size(), "?"));
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
