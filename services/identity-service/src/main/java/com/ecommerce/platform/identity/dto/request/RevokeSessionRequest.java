package com.ecommerce.platform.identity.dto.request;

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
public class RevokeSessionRequest {

    @NotBlank(message = "Session referenceId must not be blank")
    private String sessionReferenceId;

    private String userReferenceId;
}
