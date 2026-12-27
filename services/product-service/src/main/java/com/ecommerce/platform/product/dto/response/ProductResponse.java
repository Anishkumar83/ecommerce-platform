package com.ecommerce.platform.product.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * @param stockState IN, LOW or OUT, worked out from the quantity and the low-stock level
 * @param sizes empty for a product without sizes. Their stock adds up to stockQuantity
 * @param imageReferences main image first
 */
public record ProductResponse(
        String referenceId, String sellerPartyReferenceId, String sellerName, String categoryReferenceId, String categoryName,
        String sku, String name, String description, BigDecimal price, String currencyCode,
        int stockQuantity, int lowStockThreshold, String stockState, String statusCode, Long version,
        Instant createdAt, Instant updatedAt, String updatedBy, List<String> imageReferences,
        String parentCategoryReferenceId, String parentCategoryName, List<ProductDetailResponse> details,
        String audienceCode, List<ProductSizeResponse> sizes,
        BigDecimal dealPrice, Instant dealStartsAt, Instant dealEndsAt
) {
}
