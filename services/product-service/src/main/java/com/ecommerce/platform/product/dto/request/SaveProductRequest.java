package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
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

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaveProductRequest {
    /** Empty for a new product. */
    private String referenceId;
    /** Needed when updating, so a change made by somebody else is not overwritten. */
    private Long version;
    @NotBlank(message = "Choose who sells the product")
    private String sellerPartyReferenceId;
    @NotBlank(message = "Choose a category")
    private String categoryReferenceId;
    @NotBlank(message = "Enter a SKU")
    @Size(max = 64, message = "The SKU can have at most 64 characters")
    private String sku;
    @NotBlank(message = "Enter a name")
    @Size(max = 200, message = "The name can have at most 200 characters")
    private String name;
    @Size(max = 5000, message = "The description can have at most 5000 characters")
    private String description;
    @NotNull(message = "Enter a price")
    @DecimalMin(value = "0.01", message = "The price must be more than zero")
    @Digits(integer = 10, fraction = 2, message = "The price can have two decimals")
    private BigDecimal price;
    @NotBlank(message = "Choose a currency")
    @Pattern(regexp = "[A-Z]{3}", message = "The currency must be a three-letter code")
    private String currencyCode;
    @Min(value = 0, message = "The low-stock level cannot be negative")
    private Integer lowStockThreshold;
    /** The chosen details, such as cotton. Null leaves them as they are. */
    private List<String> optionReferenceIds;

    /** Needed where the category leaves it open. Null keeps what the product has. */
    @Pattern(regexp = "WOMEN|MEN|UNISEX", message = "Choose women, men or unisex")
    private String audienceCode;

    /** The sizes it comes in. Null keeps them as they are. */
    @Size(max = 20, message = "Choose at most 20 sizes")
    private List<String> sizeCodes;
}
