package com.ecommerce.platform.order.dto.request;

import jakarta.validation.constraints.NotBlank;

public record OrderReferenceRequest(@NotBlank(message = "The order reference is missing") String referenceId) {
}
