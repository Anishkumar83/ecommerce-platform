package com.ecommerce.platform.party.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PartySummaryResponse {
    private String referenceId;
    private String typeCode;
    private String displayName;
    private String legalName;
    private String statusCode;
    private String activeCode;
    private String kycStatus;
    private String workflowStep;
    private List<String> roleCodes;
    private Instant createdAt;
    private Instant updatedAt;
}
