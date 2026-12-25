package com.ecommerce.platform.identity.seed;

import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.repository.PermissionRepository;
import com.ecommerce.platform.identity.repository.RoleRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("IdentityDemoSeeder Tests")
class IdentityDemoSeederTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private PermissionRepository permissionRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private IdentityDemoSeeder identityDemoSeeder;

    @Test
    @DisplayName("Should execute idempotent seeding of roles, permissions and demo accounts")
    void testSeederExecution() {
        when(passwordEncoder.encode(anyString())).thenReturn("$2a$12$mockHashedPassword");

        when(roleRepository.existsByCode(anyString())).thenReturn(false);
        when(permissionRepository.existsByCode(anyString())).thenReturn(false);
        when(userRepository.existsByUsername(anyString())).thenReturn(false);

        IamRole mockRole = new IamRole();
        mockRole.setId(10L);
        mockRole.setRoleCode("PLATFORM_ADMIN");
        when(roleRepository.findByCode(anyString())).thenReturn(Optional.of(mockRole));

        IamPermission mockPerm = new IamPermission();
        mockPerm.setId(100L);
        when(permissionRepository.findByCode(anyString())).thenReturn(Optional.of(mockPerm));
        when(permissionRepository.isPermissionAssignedToRole(anyLong(), anyLong())).thenReturn(false);

        when(userRepository.save(any(IamUser.class))).thenAnswer(inv -> {
            IamUser u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        // Run seeder
        identityDemoSeeder.run();

        // Verify roles saved
        verify(roleRepository, atLeast(5)).save(any(IamRole.class));
        // Verify permissions saved
        verify(permissionRepository, atLeast(10)).save(any(IamPermission.class));
        // Verify demo users created
        verify(userRepository, times(9)).save(any(IamUser.class));
    }
}
