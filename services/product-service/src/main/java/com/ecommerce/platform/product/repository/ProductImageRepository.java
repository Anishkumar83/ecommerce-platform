package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.product.domain.ProductImage;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface ProductImageRepository {

    void add(Long productId, String referenceId, String contentType, byte[] data, String createdBy);

    int delete(Long productId, String referenceId);

    /** Moves the image in front of the others. */
    int makeMain(Long productId, String referenceId);

    Optional<ProductImage> findByReferenceId(String referenceId);

    /** Image references per product id, main image first. Products without images are absent. */
    Map<Long, List<String>> findReferences(Collection<Long> productIds);
}
