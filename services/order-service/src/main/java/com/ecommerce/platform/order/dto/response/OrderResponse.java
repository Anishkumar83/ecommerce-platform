package com.ecommerce.platform.order.dto.response;

import com.ecommerce.platform.order.constants.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * @param events like returns, only filled when a single order is read
 * @param exchange replaces returned goods, so there is nothing to pay
 * @param returnableUntil null while nothing can be sent back
 * @param customerUserReferenceId only for staff
 */
public record OrderResponse(
        String referenceId, String customerLogin, String sellerPartyReferenceId, String sellerName, String currencyCode, BigDecimal totalAmount,
        String paymentMethod, String statusCode, List<OrderStatus> nextStatuses, AddressResponse address, String trackingNumber, Long version,
        Instant createdAt, Instant updatedAt, List<OrderLineResponse> lines, List<OrderEventResponse> events,
        boolean exchange, Instant returnableUntil, List<ReturnResponse> returns, String customerUserReferenceId
) {
}
