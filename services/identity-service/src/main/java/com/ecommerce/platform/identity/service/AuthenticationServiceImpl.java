package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.exception.IdentityException;
import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.domain.IamRefreshToken;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.dto.request.ForgotPasswordRequest;
import com.ecommerce.platform.identity.dto.request.LoginRequest;
import com.ecommerce.platform.identity.dto.request.LogoutRequest;
import com.ecommerce.platform.identity.dto.request.RefreshTokenRequest;
import com.ecommerce.platform.identity.dto.request.ResetPasswordRequest;
import com.ecommerce.platform.identity.dto.request.ValidateTokenRequest;
import com.ecommerce.platform.identity.dto.response.LoginResponse;
import com.ecommerce.platform.identity.dto.response.TokenValidationResponse;
import com.ecommerce.platform.identity.dto.response.UserResponse;
import com.ecommerce.platform.identity.exception.AccountLockedException;
import com.ecommerce.platform.identity.exception.AuthenticationFailedException;
import com.ecommerce.platform.identity.exception.InvalidTokenException;
import com.ecommerce.platform.identity.exception.ResourceNotFoundException;
import com.ecommerce.platform.identity.repository.PermissionRepository;
import com.ecommerce.platform.identity.repository.RefreshTokenRepository;
import com.ecommerce.platform.identity.repository.RoleRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.security.JwtTokenProvider;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import io.jsonwebtoken.Claims;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Setter
@NoArgsConstructor
public class AuthenticationServiceImpl implements AuthenticationService {

    private UserRepository userRepository;
    private RoleRepository roleRepository;
    private PermissionRepository permissionRepository;
    private RefreshTokenRepository refreshTokenRepository;
    private TokenService tokenService;
    private PasswordService passwordService;
    private SessionService sessionService;
    private AuditService auditService;
    private JwtTokenProvider jwtTokenProvider;
    private MailSender mailSender;
    private String shopUrl;
    private String officeUrl;

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long LOCK_DURATION_SECONDS = 900; // 15 mins
    private static final String LOCKED = "Too many wrong passwords. Wait 15 minutes, or choose a new password.";

    /** A failed sign-in must not roll back: the count of wrong passwords is what locks the account. */
    @Override
    @Transactional(noRollbackFor = IdentityException.class)
    public LoginResponse login(LoginRequest request, String ipAddress, String userAgent) {
        String identifier = request.getUsername().trim().toLowerCase();
        log.info("Processing login request for identifier: {}", identifier);

        Optional<IamUser> userOpt = userRepository.findByUsernameOrEmail(identifier);
        if (userOpt.isEmpty()) {
            log.warn("Login failed: User not found for identifier: {}", identifier);
            if (auditService != null) {
                auditService.logLoginAttempt(identifier, ipAddress, userAgent, false, "User not found");
            }
            throw new AuthenticationFailedException("Invalid username or password");
        }

        IamUser user = userOpt.get();

        // Check if locked
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            log.warn("Login rejected: Account is locked until {} for user: {}", user.getLockedUntil(), identifier);
            if (auditService != null) {
                auditService.logLoginAttempt(identifier, ipAddress, userAgent, false, "Account locked until " + user.getLockedUntil());
            }
            throw new AccountLockedException(LOCKED);
        }

        // Check active status
        if (!"ACTIVE".equalsIgnoreCase(user.getStatusCode()) || (!"ACTV".equalsIgnoreCase(user.getActiveCode()) && !"Y".equalsIgnoreCase(user.getActiveCode()))) {
            log.warn("Login rejected: Account is inactive or suspended for user: {}", identifier);
            if (auditService != null) {
                auditService.logLoginAttempt(identifier, ipAddress, userAgent, false, "Account inactive or suspended");
            }
            throw new AuthenticationFailedException("Account is inactive or suspended");
        }

        // Verify password
        boolean passwordMatches = passwordService.matches(request.getPassword(), user.getPasswordHash());
        if (!passwordMatches) {
            int failedAttempts = user.getFailedLoginCount() + 1;
            Instant lockedUntil = null;
            if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
                lockedUntil = Instant.now().plusSeconds(LOCK_DURATION_SECONDS);
                userRepository.incrementFailedLogin(user.getId(), lockedUntil);
                log.warn("Account locked for user {} due to reaching max failed attempts: {}", identifier, MAX_FAILED_ATTEMPTS);
                if (auditService != null) {
                    auditService.logLoginAttempt(identifier, ipAddress, userAgent, false, "Max failed attempts reached. Account locked.");
                    auditService.logAuthEvent(user.getId(), user.getReferenceId(), "ACCOUNT_LOCKED", "FAILURE",
                            ipAddress, userAgent, "Account locked due to 5 consecutive failed login attempts");
                }
                throw new AccountLockedException(LOCKED);
            } else {
                userRepository.incrementFailedLogin(user.getId(), null);
                log.warn("Invalid password for user {} (failed attempt count: {})", identifier, failedAttempts);
                if (auditService != null) {
                    auditService.logLoginAttempt(identifier, ipAddress, userAgent, false, "Invalid password (attempt " + failedAttempts + ")");
                }
                throw new AuthenticationFailedException("Invalid username or password");
            }
        }

        return signIn(user, request.getDeviceId(), ipAddress, userAgent);
    }

    @Override
    @Transactional
    public LoginResponse signInConfirmed(String email, String deviceId, String ipAddress, String userAgent) {
        return signIn(userRepository.findByEmail(email).orElseThrow(), deviceId, ipAddress, userAgent);
    }

    private LoginResponse signIn(IamUser user, String deviceId, String ipAddress, String userAgent) {
        userRepository.updateLastLogin(user.getId(), Instant.now());
        log.info("User {} successfully authenticated with referenceId: {}", user.getUsername(), user.getReferenceId());

        List<String> roles = roleRepository.findRolesByUserId(user.getId())
                .stream()
                .map(IamRole::getCode)
                .collect(Collectors.toList());

        List<String> permissions = permissionRepository.findPermissionsByUserId(user.getId())
                .stream()
                .map(IamPermission::getCode)
                .collect(Collectors.toList());

        String accessToken = jwtTokenProvider.generateAccessToken(user.getUsername(), user.getReferenceId(), roles, permissions);
        String refreshToken = tokenService.createRefreshToken(user.getId(), deviceId, ipAddress);

        if (sessionService != null) {
            sessionService.createSession(user.getId(), ipAddress, userAgent);
        }

        if (auditService != null) {
            auditService.logLoginAttempt(user.getUsername(), ipAddress, userAgent, true, null);
            auditService.logAuthEvent(user.getId(), user.getReferenceId(), "LOGIN_SUCCESS", "SUCCESS",
                    ipAddress, userAgent, "User logged in successfully");
        }

        UserResponse userResponse = UserResponse.builder()
                .referenceId(user.getReferenceId())
                .username(user.getUsername())
                .email(user.getEmail())
                .statusCode(user.getStatusCode())
                .activeCode(user.getActiveCode())
                .emailVerified(user.isEmailVerified())
                .lastLoginAt(Instant.now())
                .failedLoginCount(0)
                .version(user.getVersion())
                .createdAt(user.getCreatedAt())
                .updatedAt(Instant.now())
                .roles(roles)
                .build();

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getAccessTokenExpirationSeconds())
                .user(userResponse)
                .build();
    }

    /** A stolen token ends all sessions and is then refused, so the refusal must not roll that back. */
    @Override
    @Transactional(noRollbackFor = IdentityException.class)
    public LoginResponse refreshToken(RefreshTokenRequest request, String ipAddress, String userAgent) {
        log.info("Processing refresh token request for device: {}", request.getDeviceId());
        String newRawRefreshToken = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        IamRefreshToken newRotatedToken = tokenService.validateAndRotateRefreshToken(
                request.getRefreshToken().trim(),
                request.getDeviceId(),
                ipAddress,
                newRawRefreshToken
        );

        IamUser user = userRepository.findById(newRotatedToken.getUserId())
                .orElseThrow(() -> new InvalidTokenException("User associated with token not found"));

        if (!"ACTIVE".equalsIgnoreCase(user.getStatusCode()) || (!"ACTV".equalsIgnoreCase(user.getActiveCode()) && !"Y".equalsIgnoreCase(user.getActiveCode()))) {
            log.warn("Refresh token rejected: Account is inactive or suspended for user: {}", user.getUsername());
            throw new AuthenticationFailedException("Account is inactive or suspended");
        }

        List<String> roles = roleRepository.findRolesByUserId(user.getId())
                .stream()
                .map(IamRole::getCode)
                .collect(Collectors.toList());

        List<String> permissions = permissionRepository.findPermissionsByUserId(user.getId())
                .stream()
                .map(IamPermission::getCode)
                .collect(Collectors.toList());

        String accessToken = jwtTokenProvider.generateAccessToken(user.getUsername(), user.getReferenceId(), roles, permissions);

        if (auditService != null) {
            auditService.logAuthEvent(user.getId(), user.getReferenceId(), "REFRESH_TOKEN", "SUCCESS",
                    ipAddress, userAgent, "Token refreshed successfully");
        }
        log.info("Token successfully refreshed for user: {}", user.getUsername());

        UserResponse userResponse = UserResponse.builder()
                .referenceId(user.getReferenceId())
                .username(user.getUsername())
                .email(user.getEmail())
                .statusCode(user.getStatusCode())
                .activeCode(user.getActiveCode())
                .emailVerified(user.isEmailVerified())
                .lastLoginAt(user.getLastLoginAt())
                .failedLoginCount(user.getFailedLoginCount())
                .version(user.getVersion())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .roles(roles)
                .build();

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(newRawRefreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getAccessTokenExpirationSeconds())
                .user(userResponse)
                .build();
    }

    @Override
    @Transactional
    public void logout(LogoutRequest request, String ipAddress, String userAgent) {
        log.info("Processing logout request: allSessions={}", request.isAllSessions());
        String rawToken = request.getRefreshToken().trim();
        String tokenHash = TokenHashUtil.hash(rawToken);

        Optional<IamRefreshToken> tokenOpt = refreshTokenRepository.findByTokenHash(tokenHash);
        if (tokenOpt.isPresent()) {
            IamRefreshToken token = tokenOpt.get();
            if (request.isAllSessions()) {
                tokenService.revokeAllUserTokens(token.getUserId());
                if (sessionService != null) {
                    sessionService.revokeAllUserSessions(token.getUserId());
                }
                if (auditService != null) {
                    auditService.logAuthEvent(token.getUserId(), null, "LOGOUT_ALL_SESSIONS", "SUCCESS",
                            ipAddress, userAgent, "User logged out of all sessions");
                }
                log.info("Successfully revoked all sessions for userId={}", token.getUserId());
            } else {
                tokenService.revokeRefreshToken(rawToken);
                if (auditService != null) {
                    auditService.logAuthEvent(token.getUserId(), null, "LOGOUT", "SUCCESS",
                            ipAddress, userAgent, "User logged out single session");
                }
                log.info("Successfully revoked single session token for userId={}", token.getUserId());
            }
        } else {
            log.debug("Logout called for already revoked or unknown token hash");
        }
    }

    @Override
    public TokenValidationResponse validateToken(ValidateTokenRequest request) {
        log.debug("Processing token validation request");
        String token = request.getToken().trim();
        boolean valid = jwtTokenProvider.validateToken(token);
        if (!valid) {
            log.debug("Token validation result: invalid or expired");
            return TokenValidationResponse.builder()
                    .valid(false)
                    .build();
        }

        Claims claims = jwtTokenProvider.parseAndValidateToken(token);
        String username = claims.getSubject();
        String userReferenceId = claims.get("userReferenceId", String.class);
        List<String> roles = jwtTokenProvider.getRolesFromToken(token);
        List<String> permissions = jwtTokenProvider.getPermissionsFromToken(token);
        Instant expiresAt = claims.getExpiration() != null ? claims.getExpiration().toInstant() : null;

        log.debug("Token validation successful for user: {}", username);
        return TokenValidationResponse.builder()
                .valid(true)
                .username(username)
                .userReferenceId(userReferenceId)
                .roles(roles)
                .permissions(permissions)
                .expiresAt(expiresAt)
                .build();
    }

    /** Without a transaction of its own: the link has to be saved before the mail is out. */
    @Override
    public void forgotPassword(ForgotPasswordRequest request) {
        String identifier = request.getUsernameOrEmail().trim().toLowerCase();
        log.info("Processing forgot password request for identifier: {}", identifier);
        Optional<IamUser> userOpt = userRepository.findByUsernameOrEmail(identifier);
        if (userOpt.isPresent()) {
            IamUser user = userOpt.get();
            if ("ACTIVE".equalsIgnoreCase(user.getStatusCode()) && ("ACTV".equalsIgnoreCase(user.getActiveCode()) || "Y".equalsIgnoreCase(user.getActiveCode()))) {
                String token = passwordService.generatePasswordResetToken(user);
                boolean shops = roleRepository.findRolesByUserId(user.getId()).stream().anyMatch(r -> "CUSTOMER".equals(r.getCode()));
                String link = (shops ? shopUrl : officeUrl) + "/reset-password?token=" + token;
                // In the background, because waiting for the mail server would tell a stranger that the account exists.
                Thread.startVirtualThread(() -> mailSender.send(user.getEmail(), "Choose a new password", """
                        Open this link to choose a new password. It works once, for 15 minutes.

                        %s

                        If you did not ask for this, ignore this email. Your password stays as it is.""".formatted(link)));
                log.info("Password reset token generated for user: {}", user.getUsername());
            } else {
                log.warn("Forgot password requested for inactive user: {}", identifier);
            }
        } else {
            log.info("Forgot password requested for non-existent identifier: {} (silent ignore)", identifier);
        }
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        log.info("Processing password reset confirmation");
        Long userId = passwordService.resetPassword(request.getResetToken().trim(), request.getNewPassword());
        // Whoever had got in with the old password is out, and the right person is not kept waiting by a lock.
        tokenService.revokeAllUserTokens(userId);
        if (sessionService != null) {
            sessionService.revokeAllUserSessions(userId);
        }
        userRepository.resetFailedLogin(userId);
        log.info("Password successfully reset via token");
    }
}
