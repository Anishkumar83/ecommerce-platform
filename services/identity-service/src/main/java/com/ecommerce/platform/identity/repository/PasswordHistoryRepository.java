package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.identity.domain.IamPasswordHistory;

import java.util.List;

public interface PasswordHistoryRepository {
    IamPasswordHistory save(IamPasswordHistory history);
    List<IamPasswordHistory> findRecentByUserId(Long userId, int limit);
}
