package com.ecommerce.platform.party.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class PartyStatusRequest {

    @NotBlank(message = "Reference ID is required")
    private String referenceId;

    @NotBlank(message = "Status code is required")
    @Pattern(regexp = "^(DRAFT|KYC_PENDING|VERIFIED|ACTIVE|SUSPENDED|TERMINATED)$", message = "Invalid status code")
    private String statusCode;

    private String reason;

    @NotNull(message = "Version is required for optimistic locking")
    private Long version;
}
