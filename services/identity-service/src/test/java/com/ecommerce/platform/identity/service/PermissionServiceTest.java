package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.dto.request.CreatePermissionRequest;
import com.ecommerce.platform.identity.dto.request.PermissionDetailRequest;
import com.ecommerce.platform.identity.dto.response.PermissionResponse;
import com.ecommerce.platform.identity.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.identity.repository.PermissionRepository;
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
@DisplayName("PermissionService Tests")
class PermissionServiceTest {

    @Mock
    private PermissionRepository permissionRepository;
    @Mock
    private AuditService auditService;

    private PermissionServiceImpl permissionService;

    @BeforeEach
    void setUp() {
        permissionService = new PermissionServiceImpl();
        permissionService.setPermissionRepository(permissionRepository);
        permissionService.setAuditService(auditService);
    }

    @Test
    @DisplayName("Should create permission successfully")
    void testCreatePermissionSuccess() {
        CreatePermissionRequest request = CreatePermissionRequest.builder()
                .permissionCode("ORDER_READ")
                .permissionName("Read Order")
                .resourceCode("ORDER")
                .operationCode("READ")
                .description("Can read orders")
                .build();

        when(permissionRepository.existsByCode("ORDER_READ")).thenReturn(false);
        when(permissionRepository.save(any(IamPermission.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PermissionResponse response = permissionService.createPermission(request);

        assertNotNull(response);
        assertEquals("ORDER_READ", response.getPermissionCode());
        assertEquals("ORDER", response.getResourceCode());
    }

    @Test
    @DisplayName("Should reject duplicate permission code")
    void testCreatePermissionDuplicate() {
        CreatePermissionRequest request = CreatePermissionRequest.builder()
                .permissionCode("USER_READ")
                .permissionName("Read User")
                .resourceCode("USER")
                .operationCode("READ")
                .build();

        when(permissionRepository.existsByCode("USER_READ")).thenReturn(true);

        assertThrows(ResourceAlreadyExistsException.class, () -> permissionService.createPermission(request));
    }

    @Test
    @DisplayName("Should retrieve permission details by code")
    void testGetPermissionDetailByCode() {
        IamPermission permission = IamPermission.builder()
                .referenceId("PRM001")
                .permissionCode("USER_READ")
                .permissionName("Read User")
                .resourceCode("USER")
                .operationCode("READ")
                .activeCode("ACTV")
                .build();

        when(permissionRepository.findByCode("USER_READ")).thenReturn(Optional.of(permission));

        PermissionDetailRequest request = PermissionDetailRequest.builder()
                .permissionCode("USER_READ")
                .build();

        PermissionResponse response = permissionService.getPermissionDetail(request);

        assertNotNull(response);
        assertEquals("USER_READ", response.getPermissionCode());
        assertEquals("ACTIVE", response.getStatusCode());
    }
}
