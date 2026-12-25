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
public class SavePartyAddressRequest {

    private String referenceId; // Optional: provided for update, null for create

    @NotBlank(message = "Party reference ID is required")
    private String partyReferenceId;

    @NotBlank(message = "Address type is required")
    @Pattern(regexp = "^(RESIDENTIAL|BUSINESS|BILLING|SHIPPING|REGISTERED)$", message = "Invalid address type")
    private String addressType;

    @NotBlank(message = "Address line 1 is required")
    private String addressLine1;

    private String addressLine2;

    @NotBlank(message = "City is required")
    private String city;

    private String state;

    @NotBlank(message = "Postal code is required")
    private String postalCode;

    @NotBlank(message = "Country code is required")
    private String countryCode;

    private Boolean isPrimary;
}
