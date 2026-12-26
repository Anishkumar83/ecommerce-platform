package com.ecommerce.platform.order.dto.response;

import com.ecommerce.platform.order.constants.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** @param events only filled when a single order is read */
public record OrderResponse(
        String referenceId, String customerLogin, String sellerPartyReferenceId, String sellerName, String currencyCode, BigDecimal totalAmount,
        String paymentMethod, String statusCode, List<OrderStatus> nextStatuses, AddressResponse address, String trackingNumber, Long version,
        Instant createdAt, Instant updatedAt, List<OrderLineResponse> lines, List<OrderEventResponse> events
) {
}
