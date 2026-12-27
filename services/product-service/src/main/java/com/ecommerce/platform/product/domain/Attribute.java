package com.ecommerce.platform.product.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/** A kind of product detail, such as fabric. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Attribute {
    private Long id;
    private String referenceId;
    private String name;
    private boolean multiple;
    private Integer sortOrder;
    private String activeCode;
    private Long version;
    private String createdBy;
    private String updatedBy;
    private List<AttributeOption> options; // In display order
}
