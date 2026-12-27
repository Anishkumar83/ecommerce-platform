package com.ecommerce.platform.product.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * @param referenceId empty for a new attribute
 * @param options in display order. Existing options that are left out stay as they are
 */
public record SaveAttributeRequest(
        String referenceId,
        Long version,
        @NotBlank(message = "Enter a name") @Size(max = 100, message = "The name can have at most 100 characters") String name,
        boolean multiple,
        Integer sortOrder,
        @Pattern(regexp = "ACTV|INACTV", message = "Unknown state") String activeCode,
        @Size(max = 200, message = "An attribute can have at most 200 options") List<@Valid @NotNull(message = "An option is empty") Option> options
) {

    /** @param referenceId empty for a new option */
    public record Option(
            String referenceId,
            @NotBlank(message = "Enter a name for every option") @Size(max = 100, message = "An option name can have at most 100 characters") String name,
            @Pattern(regexp = "#[0-9A-Fa-f]{6}", message = "A colour looks like #1A2B3C") String colorHex,
            @Pattern(regexp = "ACTV|INACTV", message = "Unknown state") String activeCode
    ) {
    }
}
