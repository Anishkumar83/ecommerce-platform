package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamRefreshToken;
import com.ecommerce.platform.identity.exception.InvalidTokenException;
import com.ecommerce.platform.identity.repository.RefreshTokenRepository;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("TokenService Tests")
class TokenServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private AuditService auditService;

    private TokenServiceImpl tokenService;

    @BeforeEach
    void setUp() {
        tokenService = new TokenServiceImpl();
        tokenService.setRefreshTokenRepository(refreshTokenRepository);
        tokenService.setAuditService(auditService);
    }

    @Test
    @DisplayName("Should create raw refresh token and persist hashed token")
    void testCreateRefreshToken() {
        Long userId = 100L;
        String rawToken = tokenService.createRefreshToken(userId, "device-1", "127.0.0.1");

        assertNotNull(rawToken);
        verify(refreshTokenRepository).save(any(IamRefreshToken.class));
    }

    @Test
    @DisplayName("Should rotate refresh token when valid")
    void testRotateRefreshTokenValid() {
        String rawOld = "old-raw-token";
        String oldHash = TokenHashUtil.hash(rawOld);
        Long userId = 100L;

        IamRefreshToken existing = IamRefreshToken.builder()
                .id(1L)
                .userId(userId)
                .tokenHash(oldHash)
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();

        when(refreshTokenRepository.findByTokenHash(oldHash)).thenReturn(Optional.of(existing));
        when(refreshTokenRepository.save(any(IamRefreshToken.class))).thenAnswer(invocation -> invocation.getArgument(0));

        IamRefreshToken rotated = tokenService.validateAndRotateRefreshToken(rawOld, "device-1", "127.0.0.1", "new-raw-token");

        assertNotNull(rotated);
        verify(refreshTokenRepository).revokeToken(eq(oldHash), anyString());
        verify(refreshTokenRepository).save(any(IamRefreshToken.class));
    }

    @Test
    @DisplayName("Should detect token reuse attack, revoke all user tokens, and throw InvalidTokenException")
    void testTokenReuseAttackRevokesAll() {
        String rawRevoked = "stolen-raw-token";
        String revokedHash = TokenHashUtil.hash(rawRevoked);
        Long userId = 100L;

        IamRefreshToken revokedToken = IamRefreshToken.builder()
                .id(1L)
                .userId(userId)
                .tokenHash(revokedHash)
                .statusCode("REVOKED")
                .activeCode("INAC")
                .revokedAt(Instant.now().minusSeconds(100))
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();

        when(refreshTokenRepository.findByTokenHash(revokedHash)).thenReturn(Optional.of(revokedToken));

        InvalidTokenException exception = assertThrows(InvalidTokenException.class, () ->
                tokenService.validateAndRotateRefreshToken(rawRevoked, "device-attacker", "192.168.1.1", "attempt-token")
        );

        assertTrue(exception.getMessage().contains("Token reuse detected"));
        verify(refreshTokenRepository).revokeAllUserTokens(userId);
    }

    @Test
    @DisplayName("Should reject expired refresh token")
    void testExpiredRefreshToken() {
        String rawExpired = "expired-token";
        String hash = TokenHashUtil.hash(rawExpired);

        IamRefreshToken expiredToken = IamRefreshToken.builder()
                .id(1L)
                .userId(100L)
                .tokenHash(hash)
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .expiresAt(Instant.now().minusSeconds(500))
                .build();

        when(refreshTokenRepository.findByTokenHash(hash)).thenReturn(Optional.of(expiredToken));

        assertThrows(InvalidTokenException.class, () ->
                tokenService.validateAndRotateRefreshToken(rawExpired, "device-1", "127.0.0.1", "new-token")
        );
    }
}
