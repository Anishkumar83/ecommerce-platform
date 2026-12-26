package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.product.domain.ProductImage;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class ProductImageRepositoryImpl implements ProductImageRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    private record Reference(Long productId, String referenceId) {
    }

    @Override
    public void add(Long productId, String referenceId, String contentType, byte[] data, String createdBy) {
        jdbcUpdateExecutor.update("INSERT INTO product.product_image (reference_id, product_id, position, content_type, data, created_by) "
                        + "SELECT ?, ?, COALESCE(MAX(position), 0) + 1, ?, ?, ? FROM product.product_image WHERE product_id = ?",
                referenceId, productId, contentType, data, createdBy, productId);
    }

    @Override
    public int delete(Long productId, String referenceId) {
        return jdbcUpdateExecutor.update("DELETE FROM product.product_image WHERE product_id = ? AND reference_id = ?", productId, referenceId);
    }

    @Override
    public int makeMain(Long productId, String referenceId) {
        return jdbcUpdateExecutor.update("UPDATE product.product_image SET position = (SELECT MIN(position) - 1 FROM product.product_image WHERE product_id = ?) "
                + "WHERE product_id = ? AND reference_id = ?", productId, productId, referenceId);
    }

    @Override
    public Optional<ProductImage> findByReferenceId(String referenceId) {
        RowMapper<ProductImage> row = (rs, rowNum) -> new ProductImage(rs.getString("content_type"), rs.getBytes("data"));
        return jdbcQueryExecutor.queryForOptional("SELECT content_type, data FROM product.product_image WHERE reference_id = ?", row, referenceId);
    }

    @Override
    public Map<Long, List<String>> findReferences(Collection<Long> productIds) {
        if (productIds.isEmpty()) {
            return Map.of();
        }
        RowMapper<Reference> row = (rs, rowNum) -> new Reference(rs.getLong("product_id"), rs.getString("reference_id"));
        return jdbcQueryExecutor.queryForList("SELECT product_id, reference_id FROM product.product_image WHERE product_id IN ("
                        + String.join(", ", Collections.nCopies(productIds.size(), "?")) + ") ORDER BY position, id", row, productIds.toArray())
                .stream().collect(Collectors.groupingBy(Reference::productId, Collectors.mapping(Reference::referenceId, Collectors.toList())));
    }
}
