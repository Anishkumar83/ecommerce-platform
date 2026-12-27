package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

/** @param productReferenceIds which products to give back, or null for all of them */
public record ReleaseStockRequest(@NotBlank String sourceReference, List<String> productReferenceIds) {
}
