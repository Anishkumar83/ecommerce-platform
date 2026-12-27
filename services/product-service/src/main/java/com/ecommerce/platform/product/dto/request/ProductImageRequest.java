package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;

public record ProductImageRequest(
        @NotBlank(message = "The product reference is missing") String referenceId,
        @NotBlank(message = "The image reference is missing") String imageReferenceId
) {
}
