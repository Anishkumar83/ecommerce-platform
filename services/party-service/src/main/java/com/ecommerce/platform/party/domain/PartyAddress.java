package com.ecommerce.platform.party.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@ToString
public class PartyAddress {
    private Long id;
    private String referenceId;
    private Long partyId;
    private String addressType; // RESIDENTIAL, BUSINESS, BILLING, SHIPPING, REGISTERED
    private String addressLine1;
    private String addressLine2;
    private String city;
    private String state;
    private String postalCode;
    private String countryCode;
    private Boolean isPrimary;
    private String statusCode;  // ACTIVE, INACTIVE
    private String activeCode;  // ACTV, INACTV
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private String createdBy;
    private String updatedBy;
}
