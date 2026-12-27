package com.ecommerce.platform.product.dto.response;

import com.ecommerce.platform.product.dto.request.CategoryAttributeLink;

import java.util.List;

/**
 * @param productCount products in this category itself, not in its children
 * @param attributes those attached to this category itself, not inherited ones
 */
public record CategoryResponse(
        String referenceId, String name, String description, int sortOrder, String activeCode, Long version, long productCount,
        String parentReferenceId, String parentName, long childCount, List<CategoryAttributeLink> attributes
) {
}
