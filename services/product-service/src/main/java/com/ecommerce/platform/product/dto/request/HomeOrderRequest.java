package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

/** @param referenceIds every section, from top to bottom */
public record HomeOrderRequest(@NotEmpty(message = "The order is missing") @Size(max = 200) List<String> referenceIds) {
}
