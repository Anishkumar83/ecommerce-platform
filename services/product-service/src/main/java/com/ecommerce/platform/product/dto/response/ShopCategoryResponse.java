package com.ecommerce.platform.product.dto.response;

import java.util.List;

/** @param count products on sale, those of the children included */
public record ShopCategoryResponse(
        String referenceId, String name, long count, List<NamedCount> children
) {
}
