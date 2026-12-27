package com.ecommerce.platform.product.dto.response;

import java.util.List;

/** What a product has of one attribute, such as fabric: cotton. */
public record ProductDetailResponse(
        String attributeReferenceId, String name, List<Option> options
) {

    public record Option(String referenceId, String name, String colorHex) {
    }
}
