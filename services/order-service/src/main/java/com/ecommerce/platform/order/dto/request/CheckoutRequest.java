package com.ecommerce.platform.order.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/** @param requestId made up by the browser for this purchase. Sending it again returns the same orders */
public record CheckoutRequest(
        @NotBlank(message = "The request id is missing") @Size(max = 100, message = "The request id is too long") String requestId,
        @NotNull(message = "Enter a delivery address") @Valid Address address,
        @NotEmpty(message = "Your bag is empty") @Size(max = 50, message = "An order can have at most 50 different products") @Valid List<Line> lines) {

    public record Address(
            @NotBlank(message = "Enter the name of the person receiving it") @Size(max = 150, message = "The name is too long") String recipientName,
            @NotBlank(message = "Enter a phone number") @Pattern(regexp = "\\s*((\\+91|0)[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5}\\s*", message = "Enter an Indian mobile number with 10 digits") String phone,
            @NotBlank(message = "Enter the street and number") @Size(max = 200, message = "The address is too long") String line1,
            @Size(max = 200, message = "The address is too long") String line2,
            @NotBlank(message = "Enter the city") @Size(max = 100, message = "The city is too long") String city,
            @NotBlank(message = "Choose the state") @Size(max = 100, message = "The state is too long") String state,
            @NotBlank(message = "Enter the PIN code") @Pattern(regexp = "[1-9][0-9]{5}", message = "A PIN code has 6 digits") String postalCode,
            @NotBlank(message = "We deliver within India") @Pattern(regexp = "IN", message = "We deliver within India") String countryCode) {
    }

    /**
     * @param sizeCode null for products without sizes
     * @param expectedPrice what the customer saw
     */
    public record Line(
            @NotBlank(message = "A product is missing") String productReferenceId,
            @Size(max = 10, message = "Unknown size") String sizeCode,
            @Min(value = 1, message = "Order at least one") @Max(value = 99, message = "Order at most 99 of each product") int quantity,
            @NotNull(message = "A price is missing") BigDecimal expectedPrice) {
    }
}
