package com.ecommerce.platform.product.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Category {
    private Long id;
    private String referenceId;
    private Long parentId; // Null at the top
    private String name;
    private String description;
    private Integer sortOrder;
    private String audienceCode;  // WOMEN, MEN, CHOOSE, NONE, or null as in the parent
    private String sizeScaleCode; // A SizeScale, NONE, or null as in the parent
    private String activeCode;
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private String createdBy;
    private String updatedBy;
}
