package com.ecommerce.platform.order.dto.request;

import com.ecommerce.platform.order.constants.OrderStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OrderStatusRequest(
        @NotBlank(message = "The order reference is missing") String referenceId,
        @NotNull(message = "The order version is missing") Long version,
        @NotNull(message = "Choose a status") OrderStatus statusCode,
        @Size(max = 100, message = "The tracking number is too long") String trackingNumber,
        @Size(max = 500, message = "The note is too long") String note) {
}
