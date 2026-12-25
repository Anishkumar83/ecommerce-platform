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
public class PartyUser {
    private Long id;
    private String referenceId;
    private Long partyId;
    private Long userId;                 // External Identity Service numeric ID
    private String userReferenceId;      // External Identity Service USR... reference
    private String relationCode;         // OWNER, ADMIN, MEMBER, CONTACT
    private String statusCode;           // ACTIVE, INACTIVE
    private String activeCode;           // ACTV, INACTV
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private String createdBy;
    private String updatedBy;
}
