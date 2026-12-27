package com.ecommerce.platform.product.dto.response;

import com.ecommerce.platform.product.domain.HomeContent;

import java.util.List;

/** @param products only for sections of products */
public record ShopHomeSectionResponse(
        String referenceId, String kindCode, String title, String subtitle, HomeContent content, List<ShopProductResponse> products
) {
}
