package com.ecommerce.platform.party.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PartyAddressResponse {
    private String referenceId;
    private String partyReferenceId;
    private String addressType;
    private String addressLine1;
    private String addressLine2;
    private String city;
    private String state;
    private String postalCode;
    private String countryCode;
    private Boolean isPrimary;
    private String statusCode;
    private String activeCode;
    private Instant createdAt;
    private Instant updatedAt;
}
