package com.ecommerce.platform.party.dto.network;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PartyNetworkSearchRequest {
    private String partyReferenceId;
    private String roleCode;
    private String relationCode;
    private String direction; // "BOTH", "OUTGOING", "INCOMING"
    @Builder.Default
    private Integer depth = 2;
    private String statusCode;
}
