package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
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
public class ProductStatusRequest {
    @NotBlank(message = "The product reference is missing")
    private String referenceId;
    @NotNull(message = "The product version is missing")
    private Long version;
    @NotBlank(message = "Choose a status")
    @Pattern(regexp = "DRAFT|ACTIVE|ARCHIVED", message = "Unknown status")
    private String statusCode;
}
