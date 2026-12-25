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
public class PartyRelation {
    private Long id;
    private String referenceId;
    private Long fromPartyId;
    private String fromRoleCode;
    private Long toPartyId;
    private String toRoleCode;
    private String relationCode; // COLLABORATES_WITH, REPRESENTED_BY, REFERRED_BY, MANAGES, OWNED_BY, SUBSIDIARY_OF
    private Instant effectiveFrom;
    private Instant effectiveTo;
    private String metadata;     // JSON string
    private String statusCode;   // ACTIVE, INACTIVE
    private String activeCode;   // ACTV, INACTV
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private String createdBy;
    private String updatedBy;
}
