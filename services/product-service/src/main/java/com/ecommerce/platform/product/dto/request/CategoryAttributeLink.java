package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;

/** An attribute attached to a category itself, not inherited. Sent and returned in the same form. */
public record CategoryAttributeLink(@NotBlank(message = "An attribute reference is missing") String attributeReferenceId, boolean required) {
}
