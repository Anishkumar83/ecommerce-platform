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
public class AssignRolePermissionRequest {

    @NotBlank(message = "Role code must not be blank")
    private String roleCode;

    @NotBlank(message = "Permission code must not be blank")
    private String permissionCode;

    private String idempotencyKey;
}
