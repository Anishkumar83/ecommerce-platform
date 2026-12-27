package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;

public record CategoryReferenceRequest(@NotBlank(message = "The category reference is missing") String referenceId) {
}
