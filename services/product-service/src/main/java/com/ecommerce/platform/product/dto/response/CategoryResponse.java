package com.ecommerce.platform.product.dto.response;

public record CategoryResponse(
        String referenceId, String name, String description, int sortOrder, String activeCode, Long version, long productCount
) {
}
