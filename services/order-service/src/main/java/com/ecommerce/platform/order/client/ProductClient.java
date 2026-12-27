package com.ecommerce.platform.order.client;

import com.ecommerce.platform.order.dto.request.CheckoutRequest;

import java.math.BigDecimal;
import java.util.List;

public interface ProductClient {

    /** A product as it was when its stock was taken. */
    record ReservedLine(String productReferenceId, String name, String sku, BigDecimal price, String currencyCode, int quantity,
                        String sellerPartyReferenceId, String sellerName, String imageReferenceId, String sizeCode) {
    }

    /** Takes the stock for a checkout: all of it, or none. */
    List<ReservedLine> reserve(String checkoutReference, List<CheckoutRequest.Line> lines);

    /** Safe to repeat. Null products means everything the checkout took. */
    void release(String checkoutReference, List<String> productReferences);
}
