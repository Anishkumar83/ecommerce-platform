package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.domain.IamAuthAudit;
import com.ecommerce.platform.identity.dto.request.AuditSearchRequest;
import com.ecommerce.platform.identity.dto.response.AuditLogResponse;

import java.util.List;

public interface AuditService {
    void logAuthEvent(Long userId, String userReferenceId, String action, String status, String ipAddress, String userAgent, String details);
    void logLoginAttempt(String username, String ipAddress, String userAgent, boolean success, String failureReason);
    List<IamAuthAudit> getUserAuditTrail(String userReferenceId, int limit);
    PageResult<AuditLogResponse> searchAudit(AuditSearchRequest request);
}
