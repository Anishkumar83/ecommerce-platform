package com.ecommerce.platform.product.dto.response;

import java.util.List;

/**
 * @param count products on sale, those of the children included
 * @param audienceCode WOMEN or MEN when everything in it is for them
 * @param related other main categories with something for the same people, such as shoes
 */
public record ShopCategoryResponse(
        String referenceId, String name, long count, List<NamedCount> children, String audienceCode, List<NamedCount> related
) {
}
