package com.ecommerce.platform.product.dto.response;

import java.math.BigDecimal;
import java.util.List;

/**
 * What customers may know about a product. Exact stock is left out.
 *
 * @param onlyLeft units left when it is running low, otherwise null
 * @param maxQuantity most units one order can take right now
 */
public record ShopProductResponse(
        String referenceId, String name, String description, BigDecimal price, String currencyCode, String categoryReferenceId, String categoryName,
        String sellerPartyReferenceId, String sellerName, boolean inStock, Integer onlyLeft, int maxQuantity, List<String> imageReferences,
        String parentCategoryReferenceId, String parentCategoryName, List<ProductDetailResponse> details
) {
}
