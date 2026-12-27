package com.ecommerce.platform.product.dto.response;

import java.math.BigDecimal;

/** A product as it was when its stock was taken, for the order to keep. */
public record ReservedLineResponse(
        String productReferenceId, String name, String sku, BigDecimal price, String currencyCode, int quantity,
        String sellerPartyReferenceId, String sellerName, String imageReferenceId, String sizeCode
) {
}
