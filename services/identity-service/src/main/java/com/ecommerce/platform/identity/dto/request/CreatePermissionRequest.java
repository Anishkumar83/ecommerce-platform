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
public class CreatePermissionRequest {

    @NotBlank(message = "Permission code must not be blank")
    @Size(max = 150, message = "Permission code must not exceed 150 characters")
    private String permissionCode;

    @NotBlank(message = "Permission name must not be blank")
    @Size(max = 150, message = "Permission name must not exceed 150 characters")
    private String permissionName;

    @NotBlank(message = "Resource code must not be blank")
    @Size(max = 100, message = "Resource code must not exceed 100 characters")
    private String resourceCode;

    @NotBlank(message = "Operation code must not be blank")
    @Size(max = 100, message = "Operation code must not exceed 100 characters")
    private String operationCode;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;
}
