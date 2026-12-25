package com.ecommerce.platform.party.dto.network;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NetworkEdgeDto {
    private String referenceId;
    private String fromPartyReferenceId;
    private String fromPartyName;
    private String fromRoleCode;
    private String toPartyReferenceId;
    private String toPartyName;
    private String toRoleCode;
    private String relationCode;
    private String statusCode;
    private Instant effectiveFrom;
    private Instant effectiveTo;
    private String metadata;
}
