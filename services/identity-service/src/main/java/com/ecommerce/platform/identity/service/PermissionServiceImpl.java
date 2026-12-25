package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.dto.request.CreatePermissionRequest;
import com.ecommerce.platform.identity.dto.request.PermissionDetailRequest;
import com.ecommerce.platform.identity.dto.request.PermissionSearchRequest;
import com.ecommerce.platform.identity.dto.response.PermissionResponse;
import com.ecommerce.platform.identity.exception.BadRequestException;
import com.ecommerce.platform.identity.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.identity.exception.ResourceNotFoundException;
import com.ecommerce.platform.identity.repository.PermissionRepository;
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
public class PermissionServiceImpl implements PermissionService {

    private PermissionRepository permissionRepository;
    private AuditService auditService;

    @Override
    @Transactional
    public PermissionResponse createPermission(CreatePermissionRequest request) {
        String permCode = request.getPermissionCode().trim().toUpperCase();
        log.info("Creating permission: code={}, name={}, resource={}, op={}",
                permCode, request.getPermissionName(), request.getResourceCode(), request.getOperationCode());

        if (permissionRepository.existsByCode(permCode)) {
            log.warn("Permission creation rejected: code already exists: {}", permCode);
            throw new ResourceAlreadyExistsException("Permission", "code", permCode);
        }

        IamPermission perm = IamPermission.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PERMISSION))
                .code(permCode)
                .name(request.getPermissionName().trim())
                .description(request.getDescription())
                .resource(request.getResourceCode().trim().toUpperCase())
                .action(request.getOperationCode().trim().toUpperCase())
                .activeCode("ACTV")
                .version(0L)
                .build();

        IamPermission saved = permissionRepository.save(perm);
        log.info("Successfully created permission: code={}, refId={}", saved.getCode(), saved.getReferenceId());

        if (auditService != null) {
            auditService.logAuthEvent(null, null, "CREATE_PERMISSION", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Permission created: " + permCode);
        }

        return mapToResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResult<PermissionResponse> searchPermissions(PermissionSearchRequest request) {
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        String active = "ACTIVE".equalsIgnoreCase(request.getStatusCode()) ? "ACTV" : null;

        PageResult<IamPermission> permissions = permissionRepository.findAll(pageRequest, request.getSearchText(), active);
        return permissions.map(this::mapToResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public PermissionResponse getPermissionDetail(PermissionDetailRequest request) {
        IamPermission permission;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            permission = permissionRepository.findByReferenceId(request.getReferenceId().trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Permission", "referenceId", request.getReferenceId()));
        } else if (request.getPermissionCode() != null && !request.getPermissionCode().isBlank()) {
            permission = permissionRepository.findByCode(request.getPermissionCode().trim().toUpperCase())
                    .orElseThrow(() -> new ResourceNotFoundException("Permission", "code", request.getPermissionCode()));
        } else {
            throw new BadRequestException("Either permissionCode or referenceId must be provided");
        }

        return mapToResponse(permission);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PermissionResponse> getPermissionsForRole(Long roleId) {
        return permissionRepository.findPermissionsByRoleId(roleId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PermissionResponse> getPermissionsForUser(Long userId) {
        return permissionRepository.findPermissionsByUserId(userId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PermissionResponse> getPermissionsForUserReferenceId(String userReferenceId) {
        return permissionRepository.findPermissionsByUserReferenceId(userReferenceId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private PermissionResponse mapToResponse(IamPermission permission) {
        return PermissionResponse.builder()
                .referenceId(permission.getReferenceId())
                .permissionCode(permission.getCode())
                .permissionName(permission.getName())
                .resourceCode(permission.getResource())
                .operationCode(permission.getAction())
                .description(permission.getDescription())
                .statusCode("ACTV".equalsIgnoreCase(permission.getActiveCode()) || "Y".equalsIgnoreCase(permission.getActiveCode()) ? "ACTIVE" : "INACTIVE")
                .activeCode(permission.getActiveCode())
                .version(permission.getVersion())
                .createdAt(permission.getCreatedAt())
                .build();
    }
}
