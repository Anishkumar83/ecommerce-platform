package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;

public record SellerDeliveryRequest(@NotBlank(message = "Choose a seller") String sellerPartyReferenceId) {
}
