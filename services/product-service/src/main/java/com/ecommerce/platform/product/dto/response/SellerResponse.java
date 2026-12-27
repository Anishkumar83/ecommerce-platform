package com.ecommerce.platform.product.dto.response;

/** @param canPublish false while the seller has not finished onboarding or is suspended */
public record SellerResponse(
        String partyReferenceId, String name, boolean canPublish
) {
}
