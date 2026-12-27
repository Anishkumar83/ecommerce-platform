package com.ecommerce.platform.product.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Product {
    private Long id;
    private String referenceId;
    private String sellerPartyReferenceId;
    private String sellerName;
    private Long categoryId;
    private String categoryReferenceId; // Read from the joined category
    private String categoryName;        // Read from the joined category
    private String parentCategoryReferenceId; // Null when the category is at the top
    private String parentCategoryName;
    private String audienceCode; // WOMEN, MEN, UNISEX, or null when it does not matter
    private String sku;
    private String name;
    private String description;
    private BigDecimal price;
    private String currencyCode;
    private BigDecimal dealPrice; // Null, like its times, when there is no deal
    private Instant dealStartsAt;
    private Instant dealEndsAt;
    private Integer stockQuantity;
    private Integer lowStockThreshold;
    private String statusCode; // DRAFT, ACTIVE, ARCHIVED
    private String activeCode;
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private String createdBy;
    private String updatedBy;

    public boolean isOnDeal() {
        Instant now = Instant.now();
        return dealPrice != null && !dealStartsAt.isAfter(now) && dealEndsAt.isAfter(now);
    }

    /** What a customer pays right now. */
    public BigDecimal getCurrentPrice() {
        return isOnDeal() ? dealPrice : price;
    }
}
