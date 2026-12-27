package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record DeliveryCheckRequest(
        @NotBlank(message = "Enter a PIN code") @Pattern(regexp = "[1-9][0-9]{5}", message = "A PIN code has 6 digits") String pincode,
        @NotEmpty(message = "Name at least one product") @Size(max = 100, message = "Ask for at most 100 products") List<@NotBlank String> productReferenceIds) {
}
