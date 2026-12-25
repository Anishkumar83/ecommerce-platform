package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamPasswordHistory;
import com.ecommerce.platform.identity.domain.IamPasswordReset;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.exception.InvalidTokenException;
import com.ecommerce.platform.identity.exception.PasswordPolicyException;
import com.ecommerce.platform.identity.repository.PasswordHistoryRepository;
import com.ecommerce.platform.identity.repository.PasswordResetRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PasswordService Tests")
class PasswordServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordHistoryRepository passwordHistoryRepository;
    @Mock
    private PasswordResetRepository passwordResetRepository;
    @Mock
    private AuditService auditService;

    private PasswordServiceImpl passwordService;
    private BCryptPasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        passwordService = new PasswordServiceImpl();
        passwordService.setPasswordEncoder(passwordEncoder);
        passwordService.setUserRepository(userRepository);
        passwordService.setPasswordHistoryRepository(passwordHistoryRepository);
        passwordService.setPasswordResetRepository(passwordResetRepository);
        passwordService.setAuditService(auditService);
    }

    @Test
    @DisplayName("Should validate compliant password successfully")
    void testValidPasswordPolicy() {
        assertDoesNotThrow(() -> passwordService.validatePasswordPolicy("P@ssw0rd123!"));
    }

    @Test
    @DisplayName("Should reject password failing minimum length")
    void testShortPassword() {
        assertThrows(PasswordPolicyException.class, () -> passwordService.validatePasswordPolicy("P@1a"));
    }

    @Test
    @DisplayName("Should reject password missing uppercase")
    void testMissingUppercase() {
        assertThrows(PasswordPolicyException.class, () -> passwordService.validatePasswordPolicy("password123!"));
    }

    @Test
    @DisplayName("Should reject password missing lowercase")
    void testMissingLowercase() {
        assertThrows(PasswordPolicyException.class, () -> passwordService.validatePasswordPolicy("PASSWORD123!"));
    }

    @Test
    @DisplayName("Should reject password missing digit")
    void testMissingDigit() {
        assertThrows(PasswordPolicyException.class, () -> passwordService.validatePasswordPolicy("Password!@#"));
    }

    @Test
    @DisplayName("Should reject password missing special char")
    void testMissingSpecialChar() {
        assertThrows(PasswordPolicyException.class, () -> passwordService.validatePasswordPolicy("Password123"));
    }

    @Test
    @DisplayName("Should reject password matching recently used history")
    void testPasswordHistoryRejection() {
        Long userId = 100L;
        String rawPassword = "OldPassword123!";
        String encoded = passwordEncoder.encode(rawPassword);

        IamPasswordHistory history = IamPasswordHistory.builder()
                .userId(userId)
                .passwordHash(encoded)
                .createdAt(Instant.now())
                .build();

        when(passwordHistoryRepository.findRecentByUserId(userId, 5)).thenReturn(List.of(history));

        assertThrows(PasswordPolicyException.class, () -> passwordService.checkPasswordHistory(userId, rawPassword));
    }

    @Test
    @DisplayName("Should accept password not in recent history")
    void testPasswordHistoryAcceptance() {
        Long userId = 100L;
        String oldPassword = "OldPassword123!";
        String newPassword = "NewPassword123!";
        String encoded = passwordEncoder.encode(oldPassword);

        IamPasswordHistory history = IamPasswordHistory.builder()
                .userId(userId)
                .passwordHash(encoded)
                .createdAt(Instant.now())
                .build();

        when(passwordHistoryRepository.findRecentByUserId(userId, 5)).thenReturn(List.of(history));

        assertDoesNotThrow(() -> passwordService.checkPasswordHistory(userId, newPassword));
    }

    @Test
    @DisplayName("Should generate password reset token and invalidate prior tokens")
    void testGenerateResetToken() {
        IamUser user = IamUser.builder().id(100L).referenceId("USR123").build();
        String rawToken = passwordService.generatePasswordResetToken(user);

        assertNotNull(rawToken);
        verify(passwordResetRepository).invalidateUserTokens(user.getId());
        verify(passwordResetRepository).save(any(IamPasswordReset.class));
    }

    @Test
    @DisplayName("Should successfully reset password with valid token")
    void testResetPasswordSuccess() {
        String rawToken = "valid-reset-token";
        String tokenHash = TokenHashUtil.hash(rawToken);
        Long userId = 100L;

        IamPasswordReset reset = IamPasswordReset.builder()
                .id(1L)
                .userId(userId)
                .tokenHash(tokenHash)
                .expiresAt(Instant.now().plusSeconds(900))
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .build();

        IamUser user = IamUser.builder()
                .id(userId)
                .referenceId("USR123")
                .passwordHash(passwordEncoder.encode("PreviousPassword1!"))
                .build();

        when(passwordResetRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(reset));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordHistoryRepository.findRecentByUserId(userId, 5)).thenReturn(List.of());

        passwordService.resetPassword(rawToken, "BrandNewP@ssword999!");

        verify(userRepository).updatePassword(eq(userId), anyString());
        verify(passwordResetRepository).markAsUsed(tokenHash);
        verify(passwordHistoryRepository).save(any(IamPasswordHistory.class));
    }

    @Test
    @DisplayName("Should reject password reset with expired token")
    void testResetPasswordExpiredToken() {
        String rawToken = "expired-token";
        String tokenHash = TokenHashUtil.hash(rawToken);

        IamPasswordReset reset = IamPasswordReset.builder()
                .id(1L)
                .userId(100L)
                .tokenHash(tokenHash)
                .expiresAt(Instant.now().minusSeconds(100))
                .statusCode("ACTIVE")
                .build();

        when(passwordResetRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(reset));

        assertThrows(InvalidTokenException.class, () -> passwordService.resetPassword(rawToken, "BrandNewP@ssword999!"));
    }
}
