package com.ecommerce.platform.identity.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Sign-up in the shop. There is deliberately no role here: it always creates a customer. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RegisterCustomerRequest {

    @NotBlank(message = "Enter your email address")
    @Email(message = "Enter a valid email address")
    @Size(max = 150, message = "The email address can have at most 150 characters")
    private String email;

    @NotBlank(message = "Choose a password")
    @Size(min = 8, max = 100, message = "The password needs 8 to 100 characters")
    private String password;

    private String deviceId;
}
