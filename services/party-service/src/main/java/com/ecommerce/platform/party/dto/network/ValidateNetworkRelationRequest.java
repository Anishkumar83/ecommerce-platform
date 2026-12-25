package com.ecommerce.platform.party.dto.network;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ValidateNetworkRelationRequest {
    @NotBlank(message = "Source party reference ID is required")
    private String fromPartyReferenceId;

    @NotBlank(message = "Source role code is required")
    private String fromRoleCode;

    @NotBlank(message = "Target party reference ID is required")
    private String toPartyReferenceId;

    @NotBlank(message = "Target role code is required")
    private String toRoleCode;

    @NotBlank(message = "Relation code is required")
    private String relationCode;
}
