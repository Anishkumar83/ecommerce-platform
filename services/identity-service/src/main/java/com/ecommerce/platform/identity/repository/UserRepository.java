package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.domain.IamUser;

import java.time.Instant;
import java.util.Optional;

public interface UserRepository {
    IamUser save(IamUser user);
    int update(IamUser user);
    Optional<IamUser> findById(Long id);
    Optional<IamUser> findByReferenceId(String referenceId);
    Optional<IamUser> findByUsername(String username);
    Optional<IamUser> findByEmail(String email);
    Optional<IamUser> findByUsernameOrEmail(String identifier);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
    PageResult<IamUser> findAll(PageRequest pageRequest, String search, String status, String active, String roleCode);
    void updatePassword(Long userId, String passwordHash);
    void updateLastLogin(Long userId, Instant loginTime);
    void incrementFailedLogin(Long userId, Instant lockedUntil);
    void resetFailedLogin(Long userId);
    void updateStatus(Long userId, String status);
}
