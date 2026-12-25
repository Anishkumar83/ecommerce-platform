package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.domain.IamUserSession;
import com.ecommerce.platform.identity.dto.request.SessionSearchRequest;
import com.ecommerce.platform.identity.dto.response.SessionResponse;

public interface SessionService {
    IamUserSession createSession(Long userId, String ipAddress, String userAgent);
    void touchSession(String sessionToken);
    PageResult<SessionResponse> searchSessions(SessionSearchRequest request);
    void revokeSession(String sessionReferenceId);
    void revokeAllUserSessions(Long userId);
}
