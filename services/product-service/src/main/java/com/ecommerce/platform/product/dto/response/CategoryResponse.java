package com.ecommerce.platform.product.dto.response;

import com.ecommerce.platform.product.dto.request.CategoryAttributeLink;

import java.util.List;

/**
 * @param productCount products in this category itself, not in its children
 * @param attributes those attached to this category itself, not inherited ones
 * @param audienceCode its own setting, null when it follows its parent. The same goes for sizeScaleCode
 * @param productAudience what goes for its products: WOMEN, MEN, CHOOSE, or null when it does not matter
 * @param productSizes the sizes its products can come in
 */
public record CategoryResponse(
        String referenceId, String name, String description, int sortOrder, String activeCode, Long version, long productCount,
        String parentReferenceId, String parentName, long childCount, List<CategoryAttributeLink> attributes,
        String audienceCode, String sizeScaleCode, String productAudience, List<String> productSizes
) {
}
