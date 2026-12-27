package com.ecommerce.platform.order.dto.response;

import java.math.BigDecimal;

public record OrderLineResponse(String productReferenceId, String productName, String sku, String imageReferenceId, BigDecimal unitPrice, int quantity, String sizeCode) {
}
