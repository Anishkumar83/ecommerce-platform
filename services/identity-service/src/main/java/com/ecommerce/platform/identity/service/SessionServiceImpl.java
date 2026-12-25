package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.domain.IamUserSession;
import com.ecommerce.platform.identity.dto.request.SessionSearchRequest;
import com.ecommerce.platform.identity.dto.response.SessionResponse;
import com.ecommerce.platform.identity.exception.ResourceNotFoundException;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.repository.UserSessionRepository;
import com.ecommerce.platform.identity.util.DataSanitizer;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Slf4j
@Setter
@NoArgsConstructor
public class SessionServiceImpl implements SessionService {

    private UserSessionRepository userSessionRepository;
    private UserRepository userRepository;
    private AuditService auditService;
    private long sessionValiditySeconds = 86400; // 24 hours

    @Override
    @Transactional
    public IamUserSession createSession(Long userId, String ipAddress, String userAgent) {
        String rawSessionToken = UUID.randomUUID().toString();
        String sessionTokenHash = TokenHashUtil.hash(rawSessionToken);

        Instant now = Instant.now();
        IamUserSession session = IamUserSession.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.SESSION))
                .userId(userId)
                .sessionTokenHash(sessionTokenHash)
                .ipAddress(DataSanitizer.sanitizeIp(ipAddress))
                .userAgent(userAgent != null ? (userAgent.length() > 255 ? userAgent.substring(0, 255) : userAgent) : "UNKNOWN")
                .active(true)
                .lastAccessedAt(now)
                .expiresAt(now.plusSeconds(sessionValiditySeconds))
                .createdAt(now)
                .build();

        IamUserSession saved = userSessionRepository.save(session);
        log.info("Created session refId={} for userId={}", saved.getReferenceId(), userId);
        return saved;
    }

    @Override
    @Transactional
    public void touchSession(String sessionToken) {
        String sessionTokenHash = TokenHashUtil.hash(sessionToken);
        userSessionRepository.touchSession(sessionTokenHash, Instant.now());
    }

    @Override
    @Transactional(readOnly = true)
    public PageResult<SessionResponse> searchSessions(SessionSearchRequest request) {
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        Boolean activeOnly = "ACTIVE".equalsIgnoreCase(request.getStatusCode()) ? Boolean.TRUE : null;

        PageResult<IamUserSession> result;
        if (request.getUserReferenceId() != null && !request.getUserReferenceId().isBlank()) {
            result = userSessionRepository.findByUserReferenceId(request.getUserReferenceId(), pageRequest, activeOnly);
        } else {
            // Default empty or query without user filter if needed
            result = userSessionRepository.findByUserReferenceId("", pageRequest, activeOnly);
        }

        return result.map(session -> {
            String userRef = request.getUserReferenceId();
            if (userRef == null || userRef.isBlank()) {
                userRef = userRepository.findById(session.getUserId())
                        .map(IamUser::getReferenceId)
                        .orElse("UNKNOWN");
            }

            return SessionResponse.builder()
                    .sessionReferenceId(session.getReferenceId())
                    .userReferenceId(userRef)
                    .ipAddress(session.getIpAddress())
                    .userAgent(session.getUserAgent())
                    .createdAt(session.getCreatedAt())
                    .lastAccessedAt(session.getLastAccessedAt())
                    .expiresAt(session.getExpiresAt())
                    .active(session.isActive())
                    .build();
        });
    }

    @Override
    @Transactional
    public void revokeSession(String sessionReferenceId) {
        log.info("Revoking session with refId: {}", sessionReferenceId);
        IamUserSession session = userSessionRepository.findByReferenceId(sessionReferenceId)
                .orElseThrow(() -> new ResourceNotFoundException("Session", "referenceId", sessionReferenceId));
        userSessionRepository.revokeSession(sessionReferenceId);
        log.info("Successfully revoked session: {}", sessionReferenceId);

        if (auditService != null) {
            auditService.logAuthEvent(session.getUserId(), null, "SESSION_REVOKED", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Session revoked: " + sessionReferenceId);
        }
    }

    @Override
    @Transactional
    public void revokeAllUserSessions(Long userId) {
        log.info("Revoking all active sessions for userId: {}", userId);
        userSessionRepository.revokeAllUserSessions(userId);
    }
}
