package com.ecommerce.platform.product.dto.response;

import java.util.List;

/**
 * Figures for the products the caller may see. Stock figures leave out archived products.
 *
 * @param dailyStock the last 30 days, oldest first, with quiet days as zeros
 */
public record ProductStatsResponse(
        long totalProducts, long activeProducts, long draftProducts, long archivedProducts, long lowStock, long outOfStock, long unitsInStock,
        List<NamedCount> byCategory, List<DailyStockChange> dailyStock
) {
}
