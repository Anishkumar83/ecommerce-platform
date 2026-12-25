package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamAuthAudit;

import java.util.List;

public interface AuditService {
    void logAuthEvent(Long userId, String userReferenceId, String action, String status, String ipAddress, String userAgent, String details);
    void logLoginAttempt(String username, String ipAddress, String userAgent, boolean success, String failureReason);
    List<IamAuthAudit> getUserAuditTrail(String userReferenceId, int limit);
}
