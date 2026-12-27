package com.ecommerce.platform.product.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.math.BigDecimal;
import java.util.List;

/** @param sourceReference the checkout, so its stock can be given back later */
public record ReserveStockRequest(@NotBlank String sourceReference, @NotEmpty @Valid List<Line> lines) {

    /** @param sizeCode null for products without sizes
     * @param expectedPrice what the customer saw. The reservation fails if the price has changed since.
     *                      Null for an exchange, where nothing is paid */
    public record Line(@NotBlank String productReferenceId, String sizeCode, @Min(1) @Max(99) int quantity, BigDecimal expectedPrice) {
    }
}
