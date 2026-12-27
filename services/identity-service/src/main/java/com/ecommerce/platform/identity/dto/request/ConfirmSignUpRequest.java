package com.ecommerce.platform.identity.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ConfirmSignUpRequest(
        @NotBlank(message = "The email address is missing") String email,
        @NotBlank(message = "Enter the code from the email") @Pattern(regexp = "\\s*\\d{6}\\s*", message = "The code has six digits") String code,
        String deviceId) {
}
