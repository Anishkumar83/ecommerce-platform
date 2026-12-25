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
public class PartyAudit {
    private Long id;
    private String referenceId;
    private Long partyId;
    private String eventType;
    private String eventName;
    private String entityType;
    private String entityId;
    private String actor;
    private String source;
    private String correlationId;
    private String executionId;
    private String oldData;       // JSON string
    private String newData;       // JSON string
    private String changedFields; // JSON string
    private Instant createdAt;
}
