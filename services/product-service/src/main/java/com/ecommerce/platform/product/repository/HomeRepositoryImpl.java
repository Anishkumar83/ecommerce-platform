package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ecommerce.platform.product.domain.HomeContent;
import com.ecommerce.platform.product.domain.HomeSection;
import com.ecommerce.platform.product.domain.ProductImage;
import com.ecommerce.platform.product.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class HomeRepositoryImpl implements HomeRepository {

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String SELECT = "SELECT * FROM product.home_section WHERE TRUE";
    private static final String IN_ORDER = " ORDER BY sort_order, id";

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    private static final RowMapper<HomeSection> ROW_MAPPER = (rs, rowNum) -> HomeSection.builder()
            .id(rs.getLong("id"))
            .referenceId(rs.getString("reference_id"))
            .kindCode(rs.getString("kind_code"))
            .title(rs.getString("title"))
            .subtitle(rs.getString("subtitle"))
            .content(read(rs.getString("content")))
            .sortOrder(rs.getInt("sort_order"))
            .activeCode(rs.getString("active_code"))
            .startsAt(instant(rs.getTimestamp("starts_at")))
            .endsAt(instant(rs.getTimestamp("ends_at")))
            .version(rs.getLong("version"))
            .updatedAt(instant(rs.getTimestamp("updated_at")))
            .updatedBy(rs.getString("updated_by"))
            .build();

    @Override
    public List<HomeSection> findAll() {
        return jdbcQueryExecutor.queryForList(SELECT + IN_ORDER, ROW_MAPPER);
    }

    @Override
    public List<HomeSection> findShown() {
        return jdbcQueryExecutor.queryForList(SELECT + " AND active_code = 'ACTV' AND (starts_at IS NULL OR starts_at <= CURRENT_TIMESTAMP) "
                + "AND (ends_at IS NULL OR ends_at > CURRENT_TIMESTAMP)" + IN_ORDER, ROW_MAPPER);
    }

    @Override
    public Optional<HomeSection> findByReferenceId(String referenceId) {
        return jdbcQueryExecutor.queryForOptional(SELECT + " AND reference_id = ?", ROW_MAPPER, referenceId);
    }

    @Override
    public void save(HomeSection s) {
        jdbcUpdateExecutor.update("INSERT INTO product.home_section (reference_id, kind_code, title, subtitle, content, active_code, starts_at, ends_at, created_by, updated_by, sort_order) "
                        + "SELECT ?, ?, ?, ?, ?::jsonb, ?, ?, ?, ?, ?, COALESCE(MAX(sort_order), 0) + 1 FROM product.home_section",
                s.getReferenceId(), s.getKindCode(), s.getTitle(), s.getSubtitle(), write(s.getContent()), s.getActiveCode(),
                timestamp(s.getStartsAt()), timestamp(s.getEndsAt()), s.getUpdatedBy(), s.getUpdatedBy());
    }

    @Override
    public void update(HomeSection s) {
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update("UPDATE product.home_section SET title = ?, subtitle = ?, content = ?::jsonb, active_code = ?, "
                        + "starts_at = ?, ends_at = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ? AND version = ?",
                s.getTitle(), s.getSubtitle(), write(s.getContent()), s.getActiveCode(), timestamp(s.getStartsAt()), timestamp(s.getEndsAt()),
                s.getUpdatedBy(), s.getId(), s.getVersion()), "home section", s.getId());
    }

    @Override
    public void delete(Long id) {
        jdbcUpdateExecutor.update("DELETE FROM product.home_section WHERE id = ?", id);
    }

    @Override
    public void setPosition(String referenceId, int position, String updatedBy) {
        // The version stays: moving a section must not disturb somebody who is editing it.
        jdbcUpdateExecutor.update("UPDATE product.home_section SET sort_order = ?, updated_by = ? WHERE reference_id = ? AND sort_order <> ?", position, updatedBy, referenceId, position);
    }

    @Override
    public void addImage(String referenceId, String contentType, byte[] data, String createdBy) {
        jdbcUpdateExecutor.update("INSERT INTO product.shop_image (reference_id, content_type, data, created_by) VALUES (?, ?, ?, ?)", referenceId, contentType, data, createdBy);
    }

    @Override
    public Optional<ProductImage> findImage(String referenceId) {
        RowMapper<ProductImage> row = (rs, rowNum) -> new ProductImage(rs.getString("content_type"), rs.getBytes("data"));
        return jdbcQueryExecutor.queryForOptional("SELECT content_type, data FROM product.shop_image WHERE reference_id = ?", row, referenceId);
    }

    @Override
    public long countImages(Collection<String> referenceIds) {
        if (referenceIds.isEmpty()) {
            return 0;
        }
        RowMapper<Long> row = (rs, rowNum) -> rs.getLong("n");
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(*) AS n FROM product.shop_image WHERE reference_id IN ("
                + String.join(", ", Collections.nCopies(referenceIds.size(), "?")) + ")", row, referenceIds.toArray());
    }

    @Override
    public void deleteUnusedImages() {
        jdbcUpdateExecutor.update("DELETE FROM product.shop_image i WHERE i.created_at < CURRENT_TIMESTAMP - INTERVAL '1 day' "
                + "AND NOT EXISTS (SELECT 1 FROM product.home_section s WHERE POSITION(i.reference_id IN s.content::text) > 0)");
    }

    private static HomeContent read(String json) {
        try {
            return JSON.readValue(json, HomeContent.class);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("A home section has unreadable content", ex);
        }
    }

    private static String write(HomeContent content) {
        try {
            return JSON.writeValueAsString(content);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("The content of a home section cannot be saved", ex);
        }
    }

    private static Instant instant(Timestamp time) {
        return time == null ? null : time.toInstant();
    }

    private static Timestamp timestamp(Instant time) {
        return time == null ? null : Timestamp.from(time);
    }
}
