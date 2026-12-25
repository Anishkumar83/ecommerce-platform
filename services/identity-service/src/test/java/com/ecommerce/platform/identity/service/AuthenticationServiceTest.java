package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamRefreshToken;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.dto.request.LoginRequest;
import com.ecommerce.platform.identity.dto.request.ValidateTokenRequest;
import com.ecommerce.platform.identity.dto.response.LoginResponse;
import com.ecommerce.platform.identity.dto.response.TokenValidationResponse;
import com.ecommerce.platform.identity.exception.AccountLockedException;
import com.ecommerce.platform.identity.exception.AuthenticationFailedException;
import com.ecommerce.platform.identity.repository.PermissionRepository;
import com.ecommerce.platform.identity.repository.RefreshTokenRepository;
import com.ecommerce.platform.identity.repository.RoleRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuthenticationService Tests")
class AuthenticationServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private PermissionRepository permissionRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private TokenService tokenService;
    @Mock
    private PasswordService passwordService;
    @Mock
    private SessionService sessionService;
    @Mock
    private AuditService auditService;

    private AuthenticationServiceImpl authenticationService;
    private JwtTokenProvider jwtTokenProvider;

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider();
        jwtTokenProvider.init();

        authenticationService = new AuthenticationServiceImpl();
        authenticationService.setUserRepository(userRepository);
        authenticationService.setRoleRepository(roleRepository);
        authenticationService.setPermissionRepository(permissionRepository);
        authenticationService.setRefreshTokenRepository(refreshTokenRepository);
        authenticationService.setTokenService(tokenService);
        authenticationService.setPasswordService(passwordService);
        authenticationService.setSessionService(sessionService);
        authenticationService.setAuditService(auditService);
        authenticationService.setJwtTokenProvider(jwtTokenProvider);
    }

    @Test
    @DisplayName("Should successfully authenticate user with valid credentials")
    void testSuccessfulLogin() {
        IamUser user = IamUser.builder()
                .id(1L)
                .referenceId("USR001")
                .username("admin")
                .email("admin@platform.com")
                .passwordHash("hashed-pw")
                .statusCode("ACTIVE")
                .activeCode("Y")
                .failedLoginCount(0)
                .build();

        IamRole role = IamRole.builder().roleCode("PLATFORM_ADMIN").roleName("Admin").build();

        when(userRepository.findByUsernameOrEmail("admin")).thenReturn(Optional.of(user));
        when(passwordService.matches("Admin@12345", "hashed-pw")).thenReturn(true);
        when(roleRepository.findRolesByUserId(1L)).thenReturn(List.of(role));
        when(permissionRepository.findPermissionsByUserId(1L)).thenReturn(List.of());
        when(tokenService.createRefreshToken(eq(1L), any(), any())).thenReturn("raw-refresh-token");

        LoginRequest request = LoginRequest.builder()
                .username("admin")
                .password("Admin@12345")
                .deviceId("dev-1")
                .build();

        LoginResponse response = authenticationService.login(request, "127.0.0.1", "TestAgent");

        assertNotNull(response);
        assertNotNull(response.getAccessToken());
        assertEquals("raw-refresh-token", response.getRefreshToken());
        assertEquals("admin", response.getUser().getUsername());
        verify(userRepository).updateLastLogin(eq(1L), any());
        verify(sessionService).createSession(eq(1L), eq("127.0.0.1"), eq("TestAgent"));
    }

    @Test
    @DisplayName("Should fail when user is not found")
    void testUserNotFound() {
        when(userRepository.findByUsernameOrEmail("unknown")).thenReturn(Optional.empty());

        LoginRequest request = LoginRequest.builder().username("unknown").password("Any").build();

        assertThrows(AuthenticationFailedException.class, () ->
                authenticationService.login(request, "127.0.0.1", "Agent")
        );
    }

    @Test
    @DisplayName("Should reject login when account is locked")
    void testAccountLocked() {
        IamUser user = IamUser.builder()
                .id(1L)
                .referenceId("USR001")
                .username("lockeduser")
                .statusCode("ACTIVE")
                .activeCode("Y")
                .lockedUntil(Instant.now().plusSeconds(600))
                .build();

        when(userRepository.findByUsernameOrEmail("lockeduser")).thenReturn(Optional.of(user));

        LoginRequest request = LoginRequest.builder().username("lockeduser").password("Any").build();

        assertThrows(AccountLockedException.class, () ->
                authenticationService.login(request, "127.0.0.1", "Agent")
        );
    }

    @Test
    @DisplayName("Should lock account when consecutive failed attempts reach 5")
    void testLockAccountOnFiveFailedAttempts() {
        IamUser user = IamUser.builder()
                .id(1L)
                .referenceId("USR001")
                .username("user1")
                .passwordHash("correct-hash")
                .statusCode("ACTIVE")
                .activeCode("Y")
                .failedLoginCount(4) // 4 prior failures + 1 current = 5
                .build();

        when(userRepository.findByUsernameOrEmail("user1")).thenReturn(Optional.of(user));
        when(passwordService.matches("wrong-password", "correct-hash")).thenReturn(false);

        LoginRequest request = LoginRequest.builder().username("user1").password("wrong-password").build();

        assertThrows(AccountLockedException.class, () ->
                authenticationService.login(request, "127.0.0.1", "Agent")
        );

        verify(userRepository).incrementFailedLogin(eq(1L), argThat(instant -> instant != null && instant.isAfter(Instant.now().minusSeconds(1))));
    }

    @Test
    @DisplayName("Should validate active JWT token successfully")
    void testValidateTokenSuccess() {
        String token = jwtTokenProvider.generateAccessToken("testuser", "USR999", List.of("PLATFORM_ADMIN"), List.of("USER_READ"));
        ValidateTokenRequest request = ValidateTokenRequest.builder().token(token).build();

        TokenValidationResponse response = authenticationService.validateToken(request);

        assertTrue(response.isValid());
        assertEquals("testuser", response.getUsername());
        assertEquals("USR999", response.getUserReferenceId());
        assertTrue(response.getRoles().contains("PLATFORM_ADMIN"));
    }
}
