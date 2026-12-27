package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdjustStockRequest {
    @NotBlank(message = "The product reference is missing")
    private String referenceId;
    /** Needed for products that come in sizes. */
    private String sizeCode;

    /** Units to add, or to remove when negative. */
    @NotNull(message = "Enter how many units")
    @Min(value = -1000000, message = "That is more units than one change can hold")
    @Max(value = 1000000, message = "That is more units than one change can hold")
    private Integer quantityChange;
    @NotBlank(message = "Choose a reason")
    @Pattern(regexp = "RECEIVED|SOLD|RETURNED|DAMAGED|CORRECTION", message = "Unknown reason")
    private String reasonCode;
    @Size(max = 500, message = "The note can have at most 500 characters")
    private String note;
}
