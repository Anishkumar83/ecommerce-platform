package com.ecommerce.platform.product.dto.response;

import com.ecommerce.platform.product.domain.HomeContent;

import java.time.Instant;

public record HomeSectionResponse(
        String referenceId, String kindCode, String title, String subtitle, HomeContent content, String activeCode,
        Instant startsAt, Instant endsAt, Long version, Instant updatedAt, String updatedBy
) {
}
