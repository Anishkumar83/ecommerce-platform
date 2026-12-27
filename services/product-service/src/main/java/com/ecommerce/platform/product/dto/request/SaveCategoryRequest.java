package com.ecommerce.platform.product.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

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
    /** Empty for a category at the top. */
    private String parentReferenceId;
    /** Null leaves it as it is, empty means as in the parent category. */
    @Pattern(regexp = "|WOMEN|MEN|CHOOSE|NONE", message = "Unknown audience")
    private String audienceCode;
    /** Null leaves it as it is, empty means as in the parent category. */
    @Pattern(regexp = "|CLOTHES|WAIST|SHOES|NONE", message = "Unknown kind of sizes")
    private String sizeScaleCode;
    /** In display order. Null leaves them as they are. */
    private List<@Valid @NotNull(message = "An attribute is empty") CategoryAttributeLink> attributes;
}
