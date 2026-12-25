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
public class Party {
    private Long id;
    private String referenceId;
    private String typeCode;      // PERSON or ENTITY
    private String displayName;
    private String legalName;
    private String statusCode;    // DRAFT, KYC_PENDING, VERIFIED, ACTIVE, SUSPENDED, TERMINATED
    private String activeCode;    // ACTV, INACTV
    private String kycStatus;     // PENDING, VERIFIED, SKIPPED, REJECTED
    private String workflowStep;  // BASIC_INFO, ROLES, CONTACT, ADDRESS, USERS, KYC_SUBMITTED, COMPLETED
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private String createdBy;
    private String updatedBy;
}
