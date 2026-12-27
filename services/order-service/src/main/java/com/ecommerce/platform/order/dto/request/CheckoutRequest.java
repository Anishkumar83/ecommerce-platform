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
            @NotBlank(message = "Enter a phone number") @Size(max = 40, message = "The phone number is too long") String phone,
            @NotBlank(message = "Enter the street and number") @Size(max = 200, message = "The address is too long") String line1,
            @Size(max = 200, message = "The address is too long") String line2,
            @NotBlank(message = "Enter the city") @Size(max = 100, message = "The city is too long") String city,
            @Size(max = 100, message = "The state is too long") String state,
            @NotBlank(message = "Enter the postal code") @Size(max = 20, message = "The postal code is too long") String postalCode,
            @NotBlank(message = "Enter the country") @Pattern(regexp = "[A-Z]{2,3}", message = "Enter the country as 2 or 3 letters") String countryCode) {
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
