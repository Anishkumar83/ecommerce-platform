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
public class CustomerOrder {
    private Long id;
    private String referenceId;
    private Long checkoutId;
    private String checkoutReferenceId; // Read from the joined checkout
    private String customerUserReferenceId;
    private String customerLogin;
    private String sellerPartyReferenceId;
    private String sellerName;
    private String currencyCode;
    private BigDecimal totalAmount;
    private String paymentMethod;
    private String statusCode;
    private String recipientName;
    private String phone;
    private String addressLine1;
    private String addressLine2;
    private String city;
    private String state;
    private String postalCode;
    private String countryCode;
    private String trackingNumber;
    private boolean exchange; // Replaces returned goods. Nothing to pay
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private String updatedBy;
}
