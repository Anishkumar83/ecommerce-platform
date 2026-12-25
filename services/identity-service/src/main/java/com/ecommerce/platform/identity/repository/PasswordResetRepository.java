package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.identity.domain.IamPasswordReset;

import java.util.Optional;

public interface PasswordResetRepository {
    IamPasswordReset save(IamPasswordReset reset);
    Optional<IamPasswordReset> findByTokenHash(String tokenHash);
    void markAsUsed(String tokenHash);
    void invalidateUserTokens(Long userId);
}
