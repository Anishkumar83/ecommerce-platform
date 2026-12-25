package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.dto.request.AssignRolePermissionRequest;
import com.ecommerce.platform.identity.dto.request.CreateRoleRequest;
import com.ecommerce.platform.identity.dto.request.RevokeRolePermissionRequest;
import com.ecommerce.platform.identity.dto.request.RoleDetailRequest;
import com.ecommerce.platform.identity.dto.request.RoleSearchRequest;
import com.ecommerce.platform.identity.dto.response.RoleResponse;
import com.ecommerce.platform.identity.exception.BadRequestException;
import com.ecommerce.platform.identity.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.identity.exception.ResourceNotFoundException;
import com.ecommerce.platform.identity.repository.PermissionRepository;
import com.ecommerce.platform.identity.repository.RoleRepository;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Setter
@NoArgsConstructor
public class RoleServiceImpl implements RoleService {

    private RoleRepository roleRepository;
    private PermissionRepository permissionRepository;
    private AuditService auditService;

    @Override
    @Transactional
    public RoleResponse createRole(CreateRoleRequest request) {
        String roleCode = request.getRoleCode().trim().toUpperCase();
        log.info("Creating new role: code={}, name={}", roleCode, request.getRoleName());
        if (roleRepository.existsByCode(roleCode)) {
            log.warn("Role creation rejected: code already exists: {}", roleCode);
            throw new ResourceAlreadyExistsException("Role", "code", roleCode);
        }

        IamRole role = IamRole.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.ROLE))
                .code(roleCode)
                .name(request.getRoleName().trim())
                .description(request.getDescription())
                .activeCode("ACTV")
                .version(0L)
                .build();

        IamRole saved = roleRepository.save(role);
        log.info("Successfully created role: code={}, refId={}", saved.getCode(), saved.getReferenceId());

        if (auditService != null) {
            auditService.logAuthEvent(null, null, "CREATE_ROLE", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Role created: " + roleCode);
        }

        return mapToResponse(saved, List.of());
    }

    @Override
    @Transactional(readOnly = true)
    public PageResult<RoleResponse> searchRoles(RoleSearchRequest request) {
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        String active = "ACTIVE".equalsIgnoreCase(request.getStatusCode()) ? "ACTV" : null;

        PageResult<IamRole> roles = roleRepository.findAll(pageRequest, request.getSearchText(), active);
        return roles.map(role -> {
            List<String> perms = permissionRepository.findPermissionsByRoleId(role.getId())
                    .stream()
                    .map(IamPermission::getCode)
                    .collect(Collectors.toList());
            return mapToResponse(role, perms);
        });
    }

    @Override
    @Transactional(readOnly = true)
    public RoleResponse getRoleDetail(RoleDetailRequest request) {
        IamRole role;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            role = roleRepository.findByReferenceId(request.getReferenceId().trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Role", "referenceId", request.getReferenceId()));
        } else if (request.getRoleCode() != null && !request.getRoleCode().isBlank()) {
            role = roleRepository.findByCode(request.getRoleCode().trim().toUpperCase())
                    .orElseThrow(() -> new ResourceNotFoundException("Role", "code", request.getRoleCode()));
        } else {
            throw new BadRequestException("Either roleCode or referenceId must be provided");
        }

        List<String> permissions = permissionRepository.findPermissionsByRoleId(role.getId())
                .stream()
                .map(IamPermission::getCode)
                .collect(Collectors.toList());

        return mapToResponse(role, permissions);
    }

    @Override
    @Transactional
    public void assignPermissionToRole(AssignRolePermissionRequest request) {
        log.info("Assigning permission {} to role {}", request.getPermissionCode(), request.getRoleCode());
        IamRole role = roleRepository.findByCode(request.getRoleCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Role", "code", request.getRoleCode()));

        IamPermission permission = permissionRepository.findByCode(request.getPermissionCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Permission", "code", request.getPermissionCode()));

        permissionRepository.assignPermissionToRole(role.getId(), permission.getId());
        log.info("Successfully assigned permission {} to role {}", permission.getCode(), role.getCode());

        if (auditService != null) {
            auditService.logAuthEvent(null, null, "ASSIGN_PERMISSION_ROLE", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Permission " + permission.getCode() + " assigned to role " + role.getCode());
        }
    }

    @Override
    @Transactional
    public void revokePermissionFromRole(RevokeRolePermissionRequest request) {
        log.info("Revoking permission {} from role {}", request.getPermissionCode(), request.getRoleCode());
        IamRole role = roleRepository.findByCode(request.getRoleCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Role", "code", request.getRoleCode()));

        IamPermission permission = permissionRepository.findByCode(request.getPermissionCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Permission", "code", request.getPermissionCode()));

        permissionRepository.revokePermissionFromRole(role.getId(), permission.getId());
        log.info("Successfully revoked permission {} from role {}", permission.getCode(), role.getCode());

        if (auditService != null) {
            auditService.logAuthEvent(null, null, "REVOKE_PERMISSION_ROLE", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Permission " + permission.getCode() + " revoked from role " + role.getCode());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoleResponse> getRolesForUser(Long userId) {
        return roleRepository.findRolesByUserId(userId).stream()
                .map(role -> {
                    List<String> perms = permissionRepository.findPermissionsByRoleId(role.getId())
                            .stream()
                            .map(IamPermission::getCode)
                            .collect(Collectors.toList());
                    return mapToResponse(role, perms);
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoleResponse> getRolesForUserReferenceId(String userReferenceId) {
        return roleRepository.findRolesByUserReferenceId(userReferenceId).stream()
                .map(role -> {
                    List<String> perms = permissionRepository.findPermissionsByRoleId(role.getId())
                            .stream()
                            .map(IamPermission::getCode)
                            .collect(Collectors.toList());
                    return mapToResponse(role, perms);
                })
                .collect(Collectors.toList());
    }

    private RoleResponse mapToResponse(IamRole role, List<String> permissions) {
        return RoleResponse.builder()
                .referenceId(role.getReferenceId())
                .roleCode(role.getCode())
                .roleName(role.getName())
                .description(role.getDescription())
                .statusCode("ACTV".equalsIgnoreCase(role.getActiveCode()) || "Y".equalsIgnoreCase(role.getActiveCode()) ? "ACTIVE" : "INACTIVE")
                .activeCode(role.getActiveCode())
                .version(role.getVersion())
                .createdAt(role.getCreatedAt())
                .permissions(permissions)
                .build();
    }
}
