package com.ecommerce.platform.party.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class ListPartyRolesRequest {

    @NotBlank(message = "Party reference ID is required")
    private String partyReferenceId;
}
