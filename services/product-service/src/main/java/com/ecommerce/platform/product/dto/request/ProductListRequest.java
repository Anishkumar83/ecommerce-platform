package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ProductListRequest(@NotNull @Size(max = 100, message = "Ask for at most 100 products at a time") List<String> referenceIds) {
}
