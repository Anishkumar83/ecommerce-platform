package com.ecommerce.platform.product.dto.response;

import java.util.List;

public record AttributeResponse(
        String referenceId, String name, boolean multiple, int sortOrder, String activeCode, Long version, List<AttributeOptionResponse> options
) {
}
