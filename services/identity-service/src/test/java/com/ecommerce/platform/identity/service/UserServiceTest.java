package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.dto.request.AssignUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.CreateUserRequest;
import com.ecommerce.platform.identity.dto.request.RevokeUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.UpdateUserStatusRequest;
import com.ecommerce.platform.identity.dto.response.UserResponse;
import com.ecommerce.platform.identity.exception.OptimisticLockException;
import com.ecommerce.platform.identity.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.identity.repository.RoleRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("UserService Tests")
class UserServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private RoleService roleService;
    @Mock
    private PasswordService passwordService;
    @Mock
    private AuditService auditService;

    private UserServiceImpl userService;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl();
        userService.setUserRepository(userRepository);
        userService.setRoleRepository(roleRepository);
        userService.setRoleService(roleService);
        userService.setPasswordService(passwordService);
        userService.setAuditService(auditService);
    }

    @Test
    @DisplayName("Should create user successfully")
    void testCreateUserSuccess() {
        CreateUserRequest request = CreateUserRequest.builder()
                .username("newuser")
                .email("newuser@example.com")
                .password("SecureP@ss123")
                .emailVerified(true)
                .build();

        when(userRepository.existsByUsername("newuser")).thenReturn(false);
        when(userRepository.existsByEmail("newuser@example.com")).thenReturn(false);
        when(passwordService.hashPassword("SecureP@ss123")).thenReturn("hashed-pw");
        when(userRepository.save(any(IamUser.class))).thenAnswer(invocation -> {
            IamUser u = invocation.getArgument(0);
            u.setId(10L);
            return u;
        });

        UserResponse response = userService.createUser(request);

        assertNotNull(response);
        assertEquals("newuser", response.getUsername());
        assertEquals("newuser@example.com", response.getEmail());
        verify(passwordService).recordPasswordHistory(eq(10L), eq("hashed-pw"));
    }

    @Test
    @DisplayName("Should reject user creation when username exists")
    void testCreateUserDuplicateUsername() {
        CreateUserRequest request = CreateUserRequest.builder()
                .username("existinguser")
                .email("test@example.com")
                .password("SecureP@ss123")
                .build();

        when(userRepository.existsByUsername("existinguser")).thenReturn(true);

        assertThrows(ResourceAlreadyExistsException.class, () -> userService.createUser(request));
    }

    @Test
    @DisplayName("Should update user status successfully")
    void testUpdateUserStatus() {
        IamUser user = IamUser.builder()
                .id(1L)
                .referenceId("USR001")
                .statusCode("ACTIVE")
                .version(1L)
                .build();

        when(userRepository.findByReferenceId("USR001")).thenReturn(Optional.of(user));

        UpdateUserStatusRequest request = UpdateUserStatusRequest.builder()
                .referenceId("USR001")
                .statusCode("SUSPENDED")
                .expectedVersion(1L)
                .build();

        UserResponse response = userService.updateUserStatus(request);

        assertNotNull(response);
        assertEquals("SUSPENDED", user.getStatusCode());
        verify(userRepository).update(user);
    }

    @Test
    @DisplayName("Should fail with OptimisticLockException when expectedVersion does not match")
    void testUpdateUserStatusOptimisticLockConflict() {
        IamUser user = IamUser.builder()
                .id(1L)
                .referenceId("USR001")
                .statusCode("ACTIVE")
                .version(2L) // actual version 2
                .build();

        when(userRepository.findByReferenceId("USR001")).thenReturn(Optional.of(user));

        UpdateUserStatusRequest request = UpdateUserStatusRequest.builder()
                .referenceId("USR001")
                .statusCode("SUSPENDED")
                .expectedVersion(1L) // expected version 1 != 2
                .build();

        assertThrows(OptimisticLockException.class, () -> userService.updateUserStatus(request));
    }

    @Test
    @DisplayName("Should assign role to user")
    void testAssignRoleToUser() {
        IamUser user = IamUser.builder().id(1L).referenceId("USR001").username("user1").build();
        IamRole role = IamRole.builder().id(2L).roleCode("PLATFORM_OPERATOR").build();

        when(userRepository.findByReferenceId("USR001")).thenReturn(Optional.of(user));
        when(roleRepository.findByCode("PLATFORM_OPERATOR")).thenReturn(Optional.of(role));

        AssignUserRoleRequest request = AssignUserRoleRequest.builder()
                .userReferenceId("USR001")
                .roleCode("PLATFORM_OPERATOR")
                .build();

        userService.assignRoleToUser(request, "admin");

        verify(roleRepository).assignRoleToUser(1L, 2L, "admin");
    }

    @Test
    @DisplayName("Should revoke role from user")
    void testRevokeRoleFromUser() {
        IamUser user = IamUser.builder().id(1L).referenceId("USR001").username("user1").build();
        IamRole role = IamRole.builder().id(2L).roleCode("PLATFORM_OPERATOR").build();

        when(userRepository.findByReferenceId("USR001")).thenReturn(Optional.of(user));
        when(roleRepository.findByCode("PLATFORM_OPERATOR")).thenReturn(Optional.of(role));

        RevokeUserRoleRequest request = RevokeUserRoleRequest.builder()
                .userReferenceId("USR001")
                .roleCode("PLATFORM_OPERATOR")
                .build();

        userService.revokeRoleFromUser(request);

        verify(roleRepository).revokeRoleFromUser(1L, 2L);
    }
}
