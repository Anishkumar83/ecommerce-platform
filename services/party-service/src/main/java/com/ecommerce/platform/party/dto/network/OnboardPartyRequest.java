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
public class OnboardPartyRequest {
    @NotBlank(message = "Party name is required")
    private String partyName;

    @NotBlank(message = "Party type is required (PERSON or ENTITY)")
    private String partyType;

    @NotBlank(message = "Role code is required")
    private String roleCode;

    private String adminUserReferenceId;
    private String adminUsername;
    private String relationWithPlatform; // e.g. "ONBOARDS" or "MANAGES"
    private String parentPartnerReferenceId; // optional parent partner
    private String email;
    private String phone;
}
