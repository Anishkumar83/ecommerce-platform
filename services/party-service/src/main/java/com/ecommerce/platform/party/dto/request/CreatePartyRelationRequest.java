package com.ecommerce.platform.party.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class CreatePartyRelationRequest {

    @NotBlank(message = "From party reference ID is required")
    private String fromPartyReferenceId;

    @NotBlank(message = "From role code is required")
    private String fromRoleCode;

    @NotBlank(message = "To party reference ID is required")
    private String toPartyReferenceId;

    @NotBlank(message = "To role code is required")
    private String toRoleCode;

    @NotBlank(message = "Relation code is required")
    private String relationCode;

    private Instant effectiveFrom;
    private Instant effectiveTo;
    private String metadata; // JSON payload string
}
