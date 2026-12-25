package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.CreatePermissionRequest;
import com.ecommerce.platform.identity.dto.request.PermissionDetailRequest;
import com.ecommerce.platform.identity.dto.request.PermissionSearchRequest;
import com.ecommerce.platform.identity.dto.response.ApiResponse;
import com.ecommerce.platform.identity.dto.response.PageDto;
import com.ecommerce.platform.identity.dto.response.PermissionResponse;
import com.ecommerce.platform.identity.service.PermissionService;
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
@RequestMapping("/api/v1/permissions")
@Setter
@NoArgsConstructor
public class PermissionController {

    private PermissionService permissionService;

    @PostMapping("/create")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public ApiResponse<PermissionResponse> createPermission(@Valid @RequestBody CreatePermissionRequest request) {
        log.info("REST /permissions/create called for code: {}", request.getPermissionCode());
        PermissionResponse response = permissionService.createPermission(request);
        return ApiResponse.success(response, "Permission created successfully");
    }

    @PostMapping("/search")
    @PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")
    public ApiResponse<PageDto<PermissionResponse>> searchPermissions(@Valid @RequestBody PermissionSearchRequest request) {
        log.debug("REST /permissions/search called: page={}, size={}", request.getPage(), request.getSize());
        PageResult<PermissionResponse> pageResult = permissionService.searchPermissions(request);
        return ApiResponse.success(PageDto.from(pageResult), "Permissions retrieved successfully");
    }

    @PostMapping("/detail")
    @PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")
    public ApiResponse<PermissionResponse> getPermissionDetail(@Valid @RequestBody PermissionDetailRequest request) {
        log.debug("REST /permissions/detail called: code={}, refId={}", request.getPermissionCode(), request.getReferenceId());
        PermissionResponse response = permissionService.getPermissionDetail(request);
        return ApiResponse.success(response, "Permission detail retrieved successfully");
    }
}
