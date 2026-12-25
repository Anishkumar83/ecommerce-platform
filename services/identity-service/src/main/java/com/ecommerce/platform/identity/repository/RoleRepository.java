package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.domain.IamRole;

import java.util.List;
import java.util.Optional;

public interface RoleRepository {
    IamRole save(IamRole role);
    int update(IamRole role);
    Optional<IamRole> findById(Long id);
    Optional<IamRole> findByReferenceId(String referenceId);
    Optional<IamRole> findByCode(String code);
    boolean existsByCode(String code);
    PageResult<IamRole> findAll(PageRequest pageRequest, String search, String active);
    List<IamRole> findRolesByUserId(Long userId);
    List<IamRole> findRolesByUserReferenceId(String userReferenceId);
    void assignRoleToUser(Long userId, Long roleId, String assignedBy);
    void revokeRoleFromUser(Long userId, Long roleId);
    boolean isRoleAssignedToUser(Long userId, Long roleId);
}
