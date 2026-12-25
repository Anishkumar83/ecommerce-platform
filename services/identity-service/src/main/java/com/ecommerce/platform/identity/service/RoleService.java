package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.AssignRolePermissionRequest;
import com.ecommerce.platform.identity.dto.request.CreateRoleRequest;
import com.ecommerce.platform.identity.dto.request.RevokeRolePermissionRequest;
import com.ecommerce.platform.identity.dto.request.RoleDetailRequest;
import com.ecommerce.platform.identity.dto.request.RoleSearchRequest;
import com.ecommerce.platform.identity.dto.response.RoleResponse;

import java.util.List;

public interface RoleService {
    RoleResponse createRole(CreateRoleRequest request);
    PageResult<RoleResponse> searchRoles(RoleSearchRequest request);
    RoleResponse getRoleDetail(RoleDetailRequest request);
    void assignPermissionToRole(AssignRolePermissionRequest request);
    void revokePermissionFromRole(RevokeRolePermissionRequest request);
    List<RoleResponse> getRolesForUser(Long userId);
    List<RoleResponse> getRolesForUserReferenceId(String userReferenceId);
}
