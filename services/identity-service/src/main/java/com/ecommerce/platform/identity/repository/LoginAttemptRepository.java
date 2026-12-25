package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.identity.domain.IamLoginAttempt;

import java.time.Instant;
import java.util.List;

public interface LoginAttemptRepository {
    IamLoginAttempt save(IamLoginAttempt attempt);
    List<IamLoginAttempt> findRecentAttempts(String username, int limit);
    long countRecentFailedAttempts(String username, Instant since);
}
