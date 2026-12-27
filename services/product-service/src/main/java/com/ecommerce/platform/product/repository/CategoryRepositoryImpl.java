package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class CategoryRepositoryImpl implements CategoryRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    private static final RowMapper<Category> ROW_MAPPER = (rs, rowNum) -> Category.builder()
            .id(rs.getLong("id"))
            .referenceId(rs.getString("reference_id"))
            .parentId(rs.getObject("parent_id", Long.class))
            .name(rs.getString("name"))
            .description(rs.getString("description"))
            .sortOrder(rs.getInt("sort_order"))
            .audienceCode(rs.getString("audience_code"))
            .sizeScaleCode(rs.getString("size_scale_code"))
            .activeCode(rs.getString("active_code"))
            .version(rs.getLong("version"))
            .createdAt(rs.getTimestamp("created_at").toInstant())
            .updatedAt(rs.getTimestamp("updated_at").toInstant())
            .createdBy(rs.getString("created_by"))
            .updatedBy(rs.getString("updated_by"))
            .build();

    @Override
    public Category save(Category c) {
        jdbcUpdateExecutor.update("INSERT INTO product.category (reference_id, parent_id, name, description, sort_order, active_code, created_by, updated_by, audience_code, size_scale_code) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                c.getReferenceId(), c.getParentId(), c.getName(), c.getDescription(), c.getSortOrder(), c.getActiveCode(), c.getCreatedBy(), c.getUpdatedBy(),
                c.getAudienceCode(), c.getSizeScaleCode());
        return findByReferenceId(c.getReferenceId()).orElseThrow();
    }

    @Override
    public void update(Category c) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(
                "UPDATE product.category SET parent_id = ?, name = ?, description = ?, sort_order = ?, active_code = ?, audience_code = ?, size_scale_code = ?, updated_by = ?, "
                        + "updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                c.getParentId(), c.getName(), c.getDescription(), c.getSortOrder(), c.getActiveCode(), c.getAudienceCode(), c.getSizeScaleCode(),
                c.getUpdatedBy(), c.getId(), c.getVersion()),
                "category", c.getId());
    }

    @Override
    public Optional<Category> findByReferenceId(String referenceId) {
        return jdbcQueryExecutor.queryForOptional("SELECT * FROM product.category WHERE reference_id = ?", ROW_MAPPER, referenceId);
    }

    @Override
    public boolean nameTaken(String name, Long parentId, Long exceptId) {
        return !jdbcQueryExecutor.queryForList("SELECT * FROM product.category WHERE COALESCE(parent_id, 0) = ? AND LOWER(name) = LOWER(?) AND id <> ?",
                ROW_MAPPER, parentId == null ? 0L : parentId, name, exceptId == null ? -1L : exceptId).isEmpty();
    }

    @Override
    public void spreadAudience(Long id, String audienceCode, String updatedBy) {
        jdbcUpdateExecutor.update("UPDATE product.product SET audience_code = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP, version = version + 1 "
                + "WHERE audience_code IS DISTINCT FROM ? AND category_id IN (SELECT id FROM product.category WHERE id = ? OR (parent_id = ? AND audience_code IS NULL))",
                audienceCode, updatedBy, audienceCode, id, id);
    }

    @Override
    public boolean hasChildren(Long id) {
        return !jdbcQueryExecutor.queryForList("SELECT * FROM product.category WHERE parent_id = ? LIMIT 1", ROW_MAPPER, id).isEmpty();
    }

    @Override
    public List<Category> findAll() {
        return jdbcQueryExecutor.queryForList("SELECT * FROM product.category ORDER BY sort_order, LOWER(name)", ROW_MAPPER);
    }

    @Override
    public Map<Long, Long> countProducts() {
        RowMapper<long[]> row = (rs, rowNum) -> new long[]{rs.getLong("category_id"), rs.getLong("n")};
        return jdbcQueryExecutor.queryForList(
                        "SELECT category_id, COUNT(*) AS n FROM product.product WHERE status_code <> 'ARCHIVED' GROUP BY category_id", row)
                .stream().collect(Collectors.toMap(r -> r[0], r -> r[1]));
    }
}
