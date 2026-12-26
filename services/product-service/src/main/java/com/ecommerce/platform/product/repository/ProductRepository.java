package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;

import java.util.Collection;
import java.util.Optional;

/** Where a method takes sellers, null means every seller and an empty collection means none. */
public interface ProductRepository {

    Product save(Product product);

    void update(Product product);

    void updateStatus(Long id, String statusCode, String updatedBy, Long expectedVersion);

    Optional<Product> findByReferenceId(String referenceId);

    boolean skuTaken(String sellerPartyReferenceId, String sku, Long exceptId);

    PageResult<Product> search(ProductSearchRequest request, Collection<String> sellers);

    /** Changes the stock in one statement, so two changes at once cannot lose one. False if it would drop below zero. */
    boolean adjustStock(Long productId, int change, String updatedBy);

    void addMovement(Long productId, String referenceId, int change, String reasonCode, String note, String createdBy);

    PageResult<StockMovementResponse> findMovements(Long productId, int page, int size);

    ProductStatsResponse stats(Collection<String> sellers);
}
