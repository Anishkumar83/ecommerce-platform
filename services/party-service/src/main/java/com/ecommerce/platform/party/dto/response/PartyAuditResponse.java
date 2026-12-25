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
public class PartyAuditResponse {
    private String referenceId;
    private String partyReferenceId;
    private String eventType;
    private String eventName;
    private String entityType;
    private String entityId;
    private String actor;
    private String source;
    private String correlationId;
    private String executionId;
    private String oldData;
    private String newData;
    private String changedFields;
    private Instant createdAt;
}
