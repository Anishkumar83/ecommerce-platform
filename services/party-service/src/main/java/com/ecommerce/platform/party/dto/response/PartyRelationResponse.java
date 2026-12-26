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
public class PartyRelationResponse {
    private String referenceId;
    private String fromPartyReferenceId;
    private String fromPartyName;
    private String fromRoleCode;
    private String toPartyReferenceId;
    private String toPartyName;
    private String toRoleCode;
    private String relationCode;
    private Instant effectiveFrom;
    private Instant effectiveTo;
    private String metadata;
    private String statusCode;
    private String activeCode;
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
}
