package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.domain.IamPermission;

import java.util.List;
import java.util.Optional;

public interface PermissionRepository {
    IamPermission save(IamPermission permission);
    int update(IamPermission permission);
    Optional<IamPermission> findById(Long id);
    Optional<IamPermission> findByReferenceId(String referenceId);
    Optional<IamPermission> findByCode(String code);
    boolean existsByCode(String code);
    PageResult<IamPermission> findAll(PageRequest pageRequest, String search, String active);
    List<IamPermission> findPermissionsByRoleId(Long roleId);
    List<IamPermission> findPermissionsByRoleReferenceId(String roleReferenceId);
    List<IamPermission> findPermissionsByUserId(Long userId);
    List<IamPermission> findPermissionsByUserReferenceId(String userReferenceId);
    void assignPermissionToRole(Long roleId, Long permissionId);
    void revokePermissionFromRole(Long roleId, Long permissionId);
    boolean isPermissionAssignedToRole(Long roleId, Long permissionId);
}
