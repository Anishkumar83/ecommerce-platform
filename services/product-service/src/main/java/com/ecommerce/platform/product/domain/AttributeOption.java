package com.ecommerce.platform.product.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One choice within an attribute, such as cotton. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttributeOption {
    private Long id;
    private Long attributeId;
    private String referenceId;
    private String name;
    private String colorHex;
    private Integer sortOrder;
    private String activeCode;
    private Long version;
    private String createdBy;
    private String updatedBy;
}
