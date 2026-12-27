package com.ecommerce.platform.identity.service;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamAuthAudit;
import com.ecommerce.platform.identity.domain.IamLoginAttempt;
import com.ecommerce.platform.identity.dto.request.AuditSearchRequest;
import com.ecommerce.platform.identity.dto.response.AuditLogResponse;
import com.ecommerce.platform.identity.repository.AuthAuditRepository;
import com.ecommerce.platform.identity.repository.LoginAttemptRepository;
import com.ecommerce.platform.identity.util.DataSanitizer;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Slf4j
@Setter
@NoArgsConstructor
public class AuditServiceImpl implements AuditService {

    private AuthAuditRepository authAuditRepository;
    private LoginAttemptRepository loginAttemptRepository;

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logAuthEvent(Long userId, String userReferenceId, String action, String status,
                             String ipAddress, String userAgent, String details) {
        try {
            String correlationId = MDC.get("correlationId");
            IamAuthAudit audit = IamAuthAudit.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.AUDIT))
                    .userId(userId)
                    .userReferenceId(userReferenceId)
                    .action(action)
                    .status(status)
                    .ipAddress(DataSanitizer.sanitizeIp(ipAddress))
                    .userAgent(userAgent != null ? (userAgent.length() > 255 ? userAgent.substring(0, 255) : userAgent) : "UNKNOWN")
                    .details(DataSanitizer.sanitizeJson(details))
                    .correlationId(correlationId)
                    .actor(signedInUser())
                    .createdAt(Instant.now())
                    .build();

            authAuditRepository.save(audit);
        } catch (Exception ex) {
            log.error("Failed to log auth event: action={}, user={}", action, userReferenceId, ex);
        }
    }

    private static String signedInUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null || authentication instanceof AnonymousAuthenticationToken ? null : authentication.getName();
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logLoginAttempt(String username, String ipAddress, String userAgent,
                                boolean success, String failureReason) {
        try {
            IamLoginAttempt attempt = IamLoginAttempt.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.LOGIN_ATTEMPT))
                    .username(username)
                    .ipAddress(DataSanitizer.sanitizeIp(ipAddress))
                    .userAgent(userAgent != null ? (userAgent.length() > 255 ? userAgent.substring(0, 255) : userAgent) : "UNKNOWN")
                    .success(success)
                    .failureReason(failureReason)
                    .attemptedAt(Instant.now())
                    .build();

            loginAttemptRepository.save(attempt);
        } catch (Exception ex) {
            log.error("Failed to log login attempt: username={}, success={}", username, success, ex);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<IamAuthAudit> getUserAuditTrail(String userReferenceId, int limit) {
        return authAuditRepository.findByUserReferenceId(userReferenceId, limit);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResult<AuditLogResponse> searchAudit(AuditSearchRequest request) {
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        PageResult<IamAuthAudit> result = authAuditRepository.search(
                request.getUserReferenceId(), request.getEventCode(), pageRequest);

        return result.map(audit -> AuditLogResponse.builder()
                .referenceId(audit.getReferenceId())
                .userReferenceId(audit.getUserReferenceId())
                .eventCode(audit.getEventCode())
                .resultCode(audit.getResultCode())
                .ipAddress(audit.getIpAddress())
                .userAgent(audit.getUserAgent())
                .correlationId(audit.getCorrelationId())
                .metadataJson(audit.getMetadataJson())
                .createdAt(audit.getCreatedAt())
                .build());
    }
}
