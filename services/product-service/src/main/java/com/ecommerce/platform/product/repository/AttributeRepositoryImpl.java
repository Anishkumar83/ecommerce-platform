package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.product.domain.Attribute;
import com.ecommerce.platform.product.domain.AttributeOption;
import com.ecommerce.platform.product.domain.CategoryAttribute;
import com.ecommerce.platform.product.dto.response.ProductDetailResponse;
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
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class AttributeRepositoryImpl implements AttributeRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    private static final RowMapper<AttributeOption> OPTION_MAPPER = (rs, rowNum) -> AttributeOption.builder()
            .id(rs.getLong("id"))
            .attributeId(rs.getLong("attribute_id"))
            .referenceId(rs.getString("reference_id"))
            .name(rs.getString("name"))
            .colorHex(rs.getString("color_hex"))
            .sortOrder(rs.getInt("sort_order"))
            .activeCode(rs.getString("active_code"))
            .version(rs.getLong("version"))
            .createdBy(rs.getString("created_by"))
            .updatedBy(rs.getString("updated_by"))
            .build();

    private record DetailRow(Long productId, String attributeReferenceId, String attributeName, ProductDetailResponse.Option option) {
    }

    @Override
    public Long save(Attribute a) {
        jdbcUpdateExecutor.update("INSERT INTO product.attribute (reference_id, name, multiple, sort_order, active_code, created_by, updated_by) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?)",
                a.getReferenceId(), a.getName(), a.isMultiple(), a.getSortOrder(), a.getActiveCode(), a.getCreatedBy(), a.getUpdatedBy());
        RowMapper<Long> id = (rs, rowNum) -> rs.getLong("id");
        return jdbcQueryExecutor.queryForObject("SELECT id FROM product.attribute WHERE reference_id = ?", id, a.getReferenceId());
    }

    @Override
    public void update(Attribute a) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE product.attribute SET name = ?, multiple = ?, sort_order = ?, active_code = ?, updated_by = ?, "
                        + "updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                a.getName(), a.isMultiple(), a.getSortOrder(), a.getActiveCode(), a.getUpdatedBy(), a.getId(), a.getVersion()), "attribute", a.getId());
    }

    @Override
    public void saveOption(AttributeOption o) {
        jdbcUpdateExecutor.update("INSERT INTO product.attribute_option (reference_id, attribute_id, name, color_hex, sort_order, active_code, created_by, updated_by) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                o.getReferenceId(), o.getAttributeId(), o.getName(), o.getColorHex(), o.getSortOrder(), o.getActiveCode(), o.getCreatedBy(), o.getUpdatedBy());
    }

    @Override
    public void updateOption(AttributeOption o) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE product.attribute_option SET name = ?, color_hex = ?, sort_order = ?, active_code = ?, updated_by = ?, "
                        + "updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                o.getName(), o.getColorHex(), o.getSortOrder(), o.getActiveCode(), o.getUpdatedBy(), o.getId(), o.getVersion()), "attribute option", o.getId());
    }

    @Override
    public List<Attribute> findAll() {
        Map<Long, List<AttributeOption>> options = jdbcQueryExecutor.queryForList(
                        "SELECT * FROM product.attribute_option ORDER BY sort_order, LOWER(name)", OPTION_MAPPER)
                .stream().collect(Collectors.groupingBy(AttributeOption::getAttributeId));
        RowMapper<Attribute> row = (rs, rowNum) -> Attribute.builder()
                .id(rs.getLong("id"))
                .referenceId(rs.getString("reference_id"))
                .name(rs.getString("name"))
                .multiple(rs.getBoolean("multiple"))
                .sortOrder(rs.getInt("sort_order"))
                .activeCode(rs.getString("active_code"))
                .version(rs.getLong("version"))
                .createdBy(rs.getString("created_by"))
                .updatedBy(rs.getString("updated_by"))
                .options(options.getOrDefault(rs.getLong("id"), new ArrayList<>()))
                .build();
        return jdbcQueryExecutor.queryForList("SELECT * FROM product.attribute ORDER BY sort_order, LOWER(name)", row);
    }

    @Override
    public List<CategoryAttribute> findCategoryAttributes() {
        RowMapper<CategoryAttribute> row = (rs, rowNum) -> new CategoryAttribute(rs.getLong("category_id"), rs.getLong("attribute_id"),
                rs.getString("reference_id"), rs.getBoolean("required"));
        return jdbcQueryExecutor.queryForList("SELECT ca.*, a.reference_id FROM product.category_attribute ca "
                + "JOIN product.attribute a ON a.id = ca.attribute_id ORDER BY ca.category_id, ca.sort_order", row);
    }

    @Override
    public void replaceCategoryAttributes(Long categoryId, List<CategoryAttribute> attributes) {
        jdbcUpdateExecutor.update("DELETE FROM product.category_attribute WHERE category_id = ?", categoryId);
        for (int i = 0; i < attributes.size(); i++) {
            jdbcUpdateExecutor.update("INSERT INTO product.category_attribute (category_id, attribute_id, required, sort_order) VALUES (?, ?, ?, ?)",
                    categoryId, attributes.get(i).attributeId(), attributes.get(i).required(), i);
        }
    }

    @Override
    public Map<Long, List<ProductDetailResponse>> findDetails(Collection<Long> productIds) {
        if (productIds.isEmpty()) {
            return Map.of();
        }
        RowMapper<DetailRow> row = (rs, rowNum) -> new DetailRow(rs.getLong("product_id"), rs.getString("attribute_reference"), rs.getString("attribute_name"),
                new ProductDetailResponse.Option(rs.getString("reference_id"), rs.getString("name"), rs.getString("color_hex")));
        Map<Long, Map<String, ProductDetailResponse>> found = new LinkedHashMap<>();
        jdbcQueryExecutor.queryForList("SELECT po.product_id, a.reference_id AS attribute_reference, a.name AS attribute_name, o.reference_id, o.name, o.color_hex "
                        + "FROM product.product_attribute_option po JOIN product.attribute_option o ON o.id = po.option_id "
                        + "JOIN product.attribute a ON a.id = o.attribute_id WHERE po.product_id IN (" + marks(productIds) + ") "
                        + "ORDER BY a.sort_order, LOWER(a.name), o.sort_order, LOWER(o.name)", row, productIds.toArray())
                .forEach(r -> found.computeIfAbsent(r.productId(), id -> new LinkedHashMap<>())
                        .computeIfAbsent(r.attributeReferenceId(), ref -> new ProductDetailResponse(ref, r.attributeName(), new ArrayList<>()))
                        .options().add(r.option()));
        return found.entrySet().stream().collect(Collectors.toMap(Map.Entry::getKey, e -> List.copyOf(e.getValue().values())));
    }

    @Override
    public void replaceProductOptions(Long productId, Collection<Long> optionIds) {
        jdbcUpdateExecutor.update("DELETE FROM product.product_attribute_option WHERE product_id = ?", productId);
        if (!optionIds.isEmpty()) {
            List<Object> params = new ArrayList<>(List.of(productId));
            params.addAll(optionIds);
            jdbcUpdateExecutor.update("INSERT INTO product.product_attribute_option (product_id, option_id) "
                    + "SELECT ?, id FROM product.attribute_option WHERE id IN (" + marks(optionIds) + ")", params.toArray());
        }
    }

    private static String marks(Collection<?> values) {
        return String.join(", ", Collections.nCopies(values.size(), "?"));
    }
}
