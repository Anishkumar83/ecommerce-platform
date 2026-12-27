package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamRefreshToken;
import com.ecommerce.platform.identity.exception.InvalidTokenException;
import com.ecommerce.platform.identity.repository.RefreshTokenRepository;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Slf4j
@Setter
@NoArgsConstructor
public class TokenServiceImpl implements TokenService {

    private static final long TWO_TABS_SECONDS = 30;

    private RefreshTokenRepository refreshTokenRepository;
    private AuditService auditService;
    private long refreshTokenValiditySeconds = 604800; // 7 days

    @Override
    @Transactional
    public String createRefreshToken(Long userId, String deviceInfo, String ipAddress) {
        String rawToken = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        String tokenHash = TokenHashUtil.hash(rawToken);

        IamRefreshToken token = IamRefreshToken.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.REFRESH_TOKEN))
                .userId(userId)
                .tokenHash(tokenHash)
                .deviceInfo(deviceInfo)
                .ipAddress(ipAddress)
                .expiresAt(Instant.now().plusSeconds(refreshTokenValiditySeconds))
                .revoked(false)
                .createdAt(Instant.now())
                .build();

        refreshTokenRepository.save(token);
        log.info("Created refresh token with refId={} for userId={}", token.getReferenceId(), userId);
        return rawToken;
    }

    @Override
    @Transactional(noRollbackFor = InvalidTokenException.class)
    public IamRefreshToken validateAndRotateRefreshToken(String rawRefreshToken, String deviceInfo, String ipAddress, String newRawRefreshToken) {
        String tokenHash = TokenHashUtil.hash(rawRefreshToken);
        IamRefreshToken existingToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new InvalidTokenException("Invalid refresh token"));

        if (existingToken.isRevoked()) {
            Instant revokedAt = existingToken.getRevokedAt();
            if (revokedAt != null && revokedAt.isAfter(Instant.now().minusSeconds(TWO_TABS_SECONDS))) {
                // Two tabs of one browser refreshing at the same moment look like this. A thief comes later.
                throw new InvalidTokenException("This token was just replaced by a newer one");
            }
            log.error("SECURITY ALERT: Refresh token reuse detected for user ID: {}. Revoking all tokens.", existingToken.getUserId());
            refreshTokenRepository.revokeAllUserTokens(existingToken.getUserId());
            if (auditService != null) {
                auditService.logAuthEvent(existingToken.getUserId(), null, "TOKEN_REUSE_DETECTED", "FAILURE",
                        ipAddress, deviceInfo, "Attempted reuse of revoked token: " + existingToken.getReferenceId());
            }
            throw new InvalidTokenException("Token reuse detected. All sessions terminated for security reasons.");
        }

        if (existingToken.getExpiresAt().isBefore(Instant.now())) {
            log.warn("Refresh token expired for userId={}", existingToken.getUserId());
            throw new InvalidTokenException("Refresh token has expired");
        }

        String newTokenHash = TokenHashUtil.hash(newRawRefreshToken);

        // Revoke the old token and mark replacement
        refreshTokenRepository.revokeToken(tokenHash, newTokenHash);

        // Save new rotated token
        IamRefreshToken newToken = IamRefreshToken.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.REFRESH_TOKEN))
                .userId(existingToken.getUserId())
                .tokenHash(newTokenHash)
                .deviceInfo(deviceInfo)
                .ipAddress(ipAddress)
                .expiresAt(Instant.now().plusSeconds(refreshTokenValiditySeconds))
                .revoked(false)
                .createdAt(Instant.now())
                .build();

        IamRefreshToken savedToken = refreshTokenRepository.save(newToken);
        log.info("Successfully rotated refresh token for userId={}, newRefId={}", existingToken.getUserId(), savedToken.getReferenceId());
        return savedToken;
    }

    @Override
    @Transactional
    public void revokeRefreshToken(String rawRefreshToken) {
        log.info("Revoking single refresh token");
        String tokenHash = TokenHashUtil.hash(rawRefreshToken);
        refreshTokenRepository.revokeToken(tokenHash, null);
    }

    @Override
    @Transactional
    public void revokeAllUserTokens(Long userId) {
        log.info("Revoking all refresh tokens for userId={}", userId);
        refreshTokenRepository.revokeAllUserTokens(userId);
    }
}
