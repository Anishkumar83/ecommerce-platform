package com.ecommerce.platform.party.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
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
public class AssignPartyRoleRequest {

    @NotBlank(message = "Party reference ID is required")
    private String partyReferenceId;

    @NotBlank(message = "Role code is required")
    @Pattern(regexp = "^(CUSTOMER|PARTNER|CREATOR|INFLUENCER|SELLER)$", message = "Invalid role code")
    private String roleCode;
}
