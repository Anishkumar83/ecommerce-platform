package com.ecommerce.platform.party.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreatePartyRequest {

    @NotBlank(message = "Type code is required")
    @Pattern(regexp = "^(PERSON|ENTITY)$", message = "Type code must be PERSON or ENTITY")
    private String typeCode;

    @NotBlank(message = "Display name is required")
    @Size(min = 2, max = 255, message = "Display name must be between 2 and 255 characters")
    private String displayName;

    @Size(max = 255, message = "Legal name must not exceed 255 characters")
    private String legalName;

    private List<String> initialRoles;

    // Optional initial contact
    private String primaryEmail;
    private String primaryPhone;

    // Optional initial address
    private String addressType;
    private String addressLine1;
    private String addressLine2;
    private String city;
    private String state;
    private String postalCode;
    private String countryCode;

    // Optional associated user
    private String userReferenceId;
    private String userRelationCode;

    // Workflow flag: if true, immediately attempt transition to ACTIVE (skipping KYC if configured)
    private Boolean autoActivate;
}
