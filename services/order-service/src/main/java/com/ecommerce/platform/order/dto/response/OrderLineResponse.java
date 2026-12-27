package com.ecommerce.platform.order.dto.response;

import java.math.BigDecimal;

/** @param returnable units that are not part of a return yet */
public record OrderLineResponse(String productReferenceId, String productName, String sku, String imageReferenceId, BigDecimal unitPrice, int quantity, String sizeCode, int returnable) {
}
