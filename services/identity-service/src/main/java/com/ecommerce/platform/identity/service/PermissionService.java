package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.CreatePermissionRequest;
import com.ecommerce.platform.identity.dto.request.PermissionDetailRequest;
import com.ecommerce.platform.identity.dto.request.PermissionSearchRequest;
import com.ecommerce.platform.identity.dto.response.PermissionResponse;

import java.util.List;

public interface PermissionService {
    PermissionResponse createPermission(CreatePermissionRequest request);
    PageResult<PermissionResponse> searchPermissions(PermissionSearchRequest request);
    PermissionResponse getPermissionDetail(PermissionDetailRequest request);
    List<PermissionResponse> getPermissionsForRole(Long roleId);
    List<PermissionResponse> getPermissionsForUser(Long userId);
    List<PermissionResponse> getPermissionsForUserReferenceId(String userReferenceId);
}
