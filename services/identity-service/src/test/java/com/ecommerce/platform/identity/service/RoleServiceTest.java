package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.dto.request.AssignRolePermissionRequest;
import com.ecommerce.platform.identity.dto.request.CreateRoleRequest;
import com.ecommerce.platform.identity.dto.request.RevokeRolePermissionRequest;
import com.ecommerce.platform.identity.dto.response.RoleResponse;
import com.ecommerce.platform.identity.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.identity.repository.PermissionRepository;
import com.ecommerce.platform.identity.repository.RoleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("RoleService Tests")
class RoleServiceTest {

    @Mock
    private RoleRepository roleRepository;
    @Mock
    private PermissionRepository permissionRepository;
    @Mock
    private AuditService auditService;

    private RoleServiceImpl roleService;

    @BeforeEach
    void setUp() {
        roleService = new RoleServiceImpl();
        roleService.setRoleRepository(roleRepository);
        roleService.setPermissionRepository(permissionRepository);
        roleService.setAuditService(auditService);
    }

    @Test
    @DisplayName("Should create role successfully")
    void testCreateRoleSuccess() {
        CreateRoleRequest request = CreateRoleRequest.builder()
                .roleCode("NEW_ROLE")
                .roleName("New Custom Role")
                .description("Test description")
                .build();

        when(roleRepository.existsByCode("NEW_ROLE")).thenReturn(false);
        when(roleRepository.save(any(IamRole.class))).thenAnswer(invocation -> invocation.getArgument(0));

        RoleResponse response = roleService.createRole(request);

        assertNotNull(response);
        assertEquals("NEW_ROLE", response.getRoleCode());
        assertEquals("New Custom Role", response.getRoleName());
    }

    @Test
    @DisplayName("Should reject duplicate role code")
    void testCreateRoleDuplicate() {
        CreateRoleRequest request = CreateRoleRequest.builder()
                .roleCode("EXISTING_ROLE")
                .roleName("Role")
                .build();

        when(roleRepository.existsByCode("EXISTING_ROLE")).thenReturn(true);

        assertThrows(ResourceAlreadyExistsException.class, () -> roleService.createRole(request));
    }

    @Test
    @DisplayName("Should assign permission to role")
    void testAssignPermissionToRole() {
        IamRole role = IamRole.builder().id(1L).roleCode("ROLE_TEST").build();
        IamPermission permission = IamPermission.builder().id(2L).permissionCode("USER_READ").build();

        when(roleRepository.findByCode("ROLE_TEST")).thenReturn(Optional.of(role));
        when(permissionRepository.findByCode("USER_READ")).thenReturn(Optional.of(permission));

        AssignRolePermissionRequest request = AssignRolePermissionRequest.builder()
                .roleCode("ROLE_TEST")
                .permissionCode("USER_READ")
                .build();

        roleService.assignPermissionToRole(request);

        verify(permissionRepository).assignPermissionToRole(1L, 2L);
    }

    @Test
    @DisplayName("Should revoke permission from role")
    void testRevokePermissionFromRole() {
        IamRole role = IamRole.builder().id(1L).roleCode("ROLE_TEST").build();
        IamPermission permission = IamPermission.builder().id(2L).permissionCode("USER_READ").build();

        when(roleRepository.findByCode("ROLE_TEST")).thenReturn(Optional.of(role));
        when(permissionRepository.findByCode("USER_READ")).thenReturn(Optional.of(permission));

        RevokeRolePermissionRequest request = RevokeRolePermissionRequest.builder()
                .roleCode("ROLE_TEST")
                .permissionCode("USER_READ")
                .build();

        roleService.revokePermissionFromRole(request);

        verify(permissionRepository).revokePermissionFromRole(1L, 2L);
    }
}
