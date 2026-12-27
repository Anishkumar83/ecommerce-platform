package com.ecommerce.platform.product.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

/** @param sourceReference the return. Its goods are counted once, however often this is sent */
public record ReturnStockRequest(@NotBlank String sourceReference, @NotEmpty @Valid List<Line> lines) {

    public record Line(@NotBlank String productReferenceId, String sizeCode, @Min(1) @Max(99) int quantity) {
    }
}
