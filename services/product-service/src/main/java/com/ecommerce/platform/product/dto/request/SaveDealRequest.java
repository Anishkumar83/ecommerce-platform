package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;

/** @param startsAt empty for right now */
public record SaveDealRequest(
        @NotBlank(message = "Choose a product") String referenceId,
        @NotNull(message = "The product version is missing") Long version,
        @NotNull(message = "Enter the deal price") @DecimalMin(value = "0.01", message = "The deal price must be more than zero")
        @Digits(integer = 10, fraction = 2, message = "The deal price can have two decimals") BigDecimal price,
        Instant startsAt,
        @NotNull(message = "Say when the deal ends") Instant endsAt
) {
}
