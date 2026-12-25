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
public class PartyContactResponse {
    private String referenceId;
    private String partyReferenceId;
    private String contactType;
    private String contactValue;
    private Boolean isPrimary;
    private Boolean isVerified;
    private String statusCode;
    private String activeCode;
    private Instant createdAt;
    private Instant updatedAt;
}
