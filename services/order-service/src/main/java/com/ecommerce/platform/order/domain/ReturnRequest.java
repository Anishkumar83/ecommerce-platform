package com.ecommerce.platform.order.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReturnRequest {
    private Long id;
    private String referenceId;
    private Long orderId;
    private String orderReferenceId; // Read from the joined order, like everything down to currencyCode
    private String customerUserReferenceId;
    private String customerName;
    private String sellerPartyReferenceId;
    private String sellerName;
    private String currencyCode;
    private String kindCode; // RETURN, EXCHANGE
    private String reasonCode;
    private String note;
    private String statusCode;
    private BigDecimal refundAmount;
    private String replacementOrderReferenceId;
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;

    public boolean isExchange() {
        return "EXCHANGE".equals(kindCode);
    }
}
