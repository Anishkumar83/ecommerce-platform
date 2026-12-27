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
public class HomeSection {
    private Long id;
    private String referenceId;
    private String kindCode;
    private String title;
    private String subtitle;
    private HomeContent content;
    private Integer sortOrder;
    private String activeCode;
    private Instant startsAt; // Null: from now on
    private Instant endsAt;   // Null: until somebody ends it
    private Long version;
    private Instant updatedAt;
    private String updatedBy;
}
