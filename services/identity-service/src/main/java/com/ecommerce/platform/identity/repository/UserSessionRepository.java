package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.domain.IamUserSession;

import java.time.Instant;
import java.util.Optional;

public interface UserSessionRepository {
    IamUserSession save(IamUserSession session);
    Optional<IamUserSession> findByReferenceId(String referenceId);
    Optional<IamUserSession> findBySessionTokenHash(String sessionTokenHash);
    PageResult<IamUserSession> findByUserId(Long userId, PageRequest pageRequest, Boolean activeOnly);
    PageResult<IamUserSession> findByUserReferenceId(String userReferenceId, PageRequest pageRequest, Boolean activeOnly);
    void touchSession(String sessionTokenHash, Instant lastAccessedAt);
    void revokeSession(String referenceId);
    void revokeAllUserSessions(Long userId);
}
