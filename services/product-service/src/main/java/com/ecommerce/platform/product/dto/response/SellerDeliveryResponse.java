package com.ecommerce.platform.product.dto.response;

import java.util.List;

/** The same words as when saving. Version is null for a seller who has not chosen yet and so delivers everywhere. */
public record SellerDeliveryResponse(String sellerPartyReferenceId, Long version, boolean allIndia, List<String> states, List<String> alsoPincodes, List<String> neverPincodes) {
}
