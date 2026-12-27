package com.ecommerce.platform.product.dto.response;

import java.util.List;

/**
 * An attribute that products of a category have.
 *
 * @param inherited true when it comes from the parent category
 * @param options those still in use
 */
public record CategoryAttributeResponse(
        String referenceId, String name, boolean multiple, boolean required, boolean inherited, List<AttributeOptionResponse> options
) {
}
