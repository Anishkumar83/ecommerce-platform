package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.AssignRolePermissionRequest;
import com.ecommerce.platform.identity.dto.request.CreateRoleRequest;
import com.ecommerce.platform.identity.dto.request.RevokeRolePermissionRequest;
import com.ecommerce.platform.identity.dto.request.RoleDetailRequest;
import com.ecommerce.platform.identity.dto.request.RoleSearchRequest;
import com.ecommerce.platform.identity.dto.response.ApiResponse;
import com.ecommerce.platform.identity.dto.response.PageDto;
import com.ecommerce.platform.identity.dto.response.RoleResponse;
import com.ecommerce.platform.identity.service.RoleService;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/roles")
@Setter
@NoArgsConstructor
public class RoleController {

    private RoleService roleService;

    @PostMapping("/create")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public ApiResponse<RoleResponse> createRole(@Valid @RequestBody CreateRoleRequest request) {
        log.info("REST /roles/create called for code: {}", request.getRoleCode());
        RoleResponse response = roleService.createRole(request);
        return ApiResponse.success(response, "Role created successfully");
    }

    @PostMapping("/search")
    @PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")
    public ApiResponse<PageDto<RoleResponse>> searchRoles(@Valid @RequestBody RoleSearchRequest request) {
        log.debug("REST /roles/search called: page={}, size={}", request.getPage(), request.getSize());
        PageResult<RoleResponse> pageResult = roleService.searchRoles(request);
        return ApiResponse.success(PageDto.from(pageResult), "Roles retrieved successfully");
    }

    @PostMapping("/detail")
    @PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")
    public ApiResponse<RoleResponse> getRoleDetail(@Valid @RequestBody RoleDetailRequest request) {
        log.debug("REST /roles/detail called: code={}, refId={}", request.getRoleCode(), request.getReferenceId());
        RoleResponse response = roleService.getRoleDetail(request);
        return ApiResponse.success(response, "Role detail retrieved successfully");
    }

    @PostMapping("/assign-permission")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public ApiResponse<Void> assignPermission(@Valid @RequestBody AssignRolePermissionRequest request) {
        log.info("REST /roles/assign-permission called: perm={}, role={}", request.getPermissionCode(), request.getRoleCode());
        roleService.assignPermissionToRole(request);
        return ApiResponse.success(null, "Permission assigned to role successfully");
    }

    @PostMapping("/revoke-permission")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public ApiResponse<Void> revokePermission(@Valid @RequestBody RevokeRolePermissionRequest request) {
        log.info("REST /roles/revoke-permission called: perm={}, role={}", request.getPermissionCode(), request.getRoleCode());
        roleService.revokePermissionFromRole(request);
        return ApiResponse.success(null, "Permission revoked from role successfully");
    }
}
