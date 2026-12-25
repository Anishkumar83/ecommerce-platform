package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.identity.domain.IamRefreshToken;

import java.util.List;
import java.util.Optional;

public interface RefreshTokenRepository {
    IamRefreshToken save(IamRefreshToken token);
    Optional<IamRefreshToken> findByTokenHash(String tokenHash);
    Optional<IamRefreshToken> findByReferenceId(String referenceId);
    List<IamRefreshToken> findActiveTokensByUserId(Long userId);
    void revokeToken(String tokenHash, String replacedByTokenHash);
    void revokeAllUserTokens(Long userId);
}
