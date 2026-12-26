package com.ecommerce.platform.product.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

/** @param stockState IN, LOW or OUT, worked out from the quantity and the low-stock level */
public record ProductResponse(
        String referenceId, String sellerPartyReferenceId, String sellerName, String categoryReferenceId, String categoryName,
        String sku, String name, String description, BigDecimal price, String currencyCode,
        int stockQuantity, int lowStockThreshold, String stockState, String statusCode, Long version,
        Instant createdAt, Instant updatedAt, String updatedBy
) {
}
