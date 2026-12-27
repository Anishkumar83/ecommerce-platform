package com.ecommerce.platform.product.domain;

/** An attribute attached to a category. */
public record CategoryAttribute(Long categoryId, Long attributeId, String attributeReferenceId, boolean required) {
}
