package com.ecommerce.platform.product.dto.request;

import com.ecommerce.platform.product.domain.HomeContent;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** @param referenceId empty for a new section, which goes to the end */
public record SaveHomeSectionRequest(
        String referenceId, Long version,
        @NotNull(message = "Choose what kind of section it is")
        @Pattern(regexp = "BANNERS|TILES|PRODUCTS|CATEGORIES|STORIES|PROMISES|COLOURS|GLANCE", message = "Unknown kind of section") String kindCode,
        @Size(max = 150, message = "The title can have at most 150 characters") String title,
        @Size(max = 300, message = "The line below the title can have at most 300 characters") String subtitle,
        @NotNull(message = "The section is empty") @Valid HomeContent content,
        @Pattern(regexp = "ACTV|INACTV", message = "Unknown state") String activeCode,
        Instant startsAt, Instant endsAt
) {
}
