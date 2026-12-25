package com.ecommerce.platform.party.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PartyRelationStatusRequest {

    @NotBlank(message = "Reference ID is required")
    private String referenceId;

    @NotBlank(message = "Status code is required")
    private String statusCode; // ACTIVE, INACTIVE

    @NotNull(message = "Version is required for optimistic locking")
    private Long version;
}
