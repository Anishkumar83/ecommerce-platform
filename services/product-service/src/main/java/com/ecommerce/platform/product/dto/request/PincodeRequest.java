package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record PincodeRequest(@NotBlank(message = "Enter a PIN code") @Pattern(regexp = "[1-9][0-9]{5}", message = "A PIN code has 6 digits") String pincode) {
}
