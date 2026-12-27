package com.ecommerce.platform.order.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateReturnRequest(
        @NotBlank(message = "The order reference is missing") String orderReferenceId,
        @NotNull(message = "Choose money back or another size") @Pattern(regexp = "RETURN|EXCHANGE", message = "Choose money back or another size") String kindCode,
        @NotNull(message = "Tell us why") @Pattern(regexp = "TOO_SMALL|TOO_BIG|NOT_AS_SHOWN|DAMAGED|CHANGED_MIND|OTHER", message = "Unknown reason") String reasonCode,
        @Size(max = 500, message = "The note is too long") String note,
        @NotEmpty(message = "Choose what you want to send back") @Size(max = 50) @Valid List<Line> lines) {

    /**
     * @param sizeCode the size that was bought, null for products without sizes
     * @param newSizeCode the size wanted instead. Only for an exchange
     */
    public record Line(
            @NotBlank(message = "A product is missing") String productReferenceId,
            String sizeCode,
            @Min(value = 1, message = "Send back at least one") @Max(value = 99, message = "That is more than one order can hold") int quantity,
            @Size(max = 10, message = "Unknown size") String newSizeCode) {
    }
}
