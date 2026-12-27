package com.ecommerce.platform.order.dto.response;

import com.ecommerce.platform.order.constants.ReturnStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * @param refundAmount what the customer gets back, 0 for an exchange
 * @param replacementOrderReferenceId the order that brings the new size, once it exists
 */
public record ReturnResponse(
        String referenceId, String orderReferenceId, String customerName, String sellerName, String currencyCode, String kindCode, String reasonCode,
        String note, String statusCode, List<ReturnStatus> nextStatuses, BigDecimal refundAmount, String replacementOrderReferenceId, Long version,
        Instant createdAt, Instant updatedAt, List<Line> lines, List<OrderEventResponse> events
) {
    public record Line(String productReferenceId, String productName, String sku, String imageReferenceId, BigDecimal unitPrice, int quantity,
                       String sizeCode, String newSizeCode) {
    }
}
