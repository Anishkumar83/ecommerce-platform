package com.ecommerce.platform.identity.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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
public class CreateRoleRequest {

    @NotBlank(message = "Role code must not be blank")
    @Size(max = 100, message = "Role code must not exceed 100 characters")
    private String roleCode;

    @NotBlank(message = "Role name must not be blank")
    @Size(max = 150, message = "Role name must not exceed 150 characters")
    private String roleName;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;

    private String idempotencyKey;
}
