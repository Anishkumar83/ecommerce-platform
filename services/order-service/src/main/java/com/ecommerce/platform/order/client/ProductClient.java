package com.ecommerce.platform.order.client;

import com.ecommerce.platform.order.dto.request.CheckoutRequest;

import java.math.BigDecimal;
import java.util.List;

public interface ProductClient {

    /** A product as it was when its stock was taken. */
    record ReservedLine(String productReferenceId, String name, String sku, BigDecimal price, String currencyCode, int quantity,
                        String sellerPartyReferenceId, String sellerName, String imageReferenceId, String sizeCode) {
    }

    /** Takes the stock for a checkout: all of it, or none. Also none when something is not delivered to this PIN code. */
    List<ReservedLine> reserve(String checkoutReference, String pincode, List<CheckoutRequest.Line> lines);

    /** One product of an exchange or return. */
    record Goods(String productReferenceId, String sizeCode, int quantity) {
    }

    /** Like reserve, but nothing is paid, so prices do not matter. */
    void hold(String returnReference, List<Goods> goods);

    /** Counts returned goods as stock again. Safe to repeat. */
    void takeBack(String returnReference, List<Goods> goods);

    /** Safe to repeat. Null products means everything the checkout took. */
    void release(String checkoutReference, List<String> productReferences);
}
