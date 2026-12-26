package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class SaveCategoryRequest {
    /** Empty for a new category. */
    private String referenceId;
    private Long version;
    @NotBlank(message = "Enter a name")
    @Size(max = 100, message = "The name can have at most 100 characters")
    private String name;
    @Size(max = 500, message = "The description can have at most 500 characters")
    private String description;
    private Integer sortOrder;
    @Pattern(regexp = "ACTV|INACTV", message = "Unknown state")
    private String activeCode;
}
