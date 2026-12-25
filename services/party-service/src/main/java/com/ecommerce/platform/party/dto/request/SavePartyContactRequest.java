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
public class SavePartyContactRequest {

    private String referenceId; // Optional: provided for update, null for create

    @NotBlank(message = "Party reference ID is required")
    private String partyReferenceId;

    @NotBlank(message = "Contact type is required")
    @Pattern(regexp = "^(EMAIL|MOBILE|PHONE)$", message = "Invalid contact type")
    private String contactType;

    @NotBlank(message = "Contact value is required")
    private String contactValue;

    private Boolean isPrimary;
    private Boolean isVerified;
}
