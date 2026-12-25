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
public class AssignUserRoleRequest {

    @NotBlank(message = "User referenceId must not be blank")
    private String userReferenceId;

    @NotBlank(message = "Role code must not be blank")
    private String roleCode;

    private String idempotencyKey;
}
