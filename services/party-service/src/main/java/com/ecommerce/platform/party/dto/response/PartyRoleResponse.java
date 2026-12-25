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
public class PartyRoleResponse {
    private String referenceId;
    private String partyReferenceId;
    private String roleCode;
    private String statusCode;
    private String activeCode;
    private Instant createdAt;
    private Instant updatedAt;
}
