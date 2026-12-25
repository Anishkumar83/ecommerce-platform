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
public class AssociatePartyUserRequest {

    @NotBlank(message = "Party reference ID is required")
    private String partyReferenceId;

    @NotBlank(message = "User reference ID is required")
    private String userReferenceId;

    @NotBlank(message = "Relation code is required")
    @Pattern(regexp = "^(OWNER|ADMIN|MEMBER|CONTACT)$", message = "Invalid user relation code")
    private String relationCode;
}
