package com.ecommerce.platform.product.dto.response;

public record NamedCount(
        String referenceId, String name, long count
) {
}
