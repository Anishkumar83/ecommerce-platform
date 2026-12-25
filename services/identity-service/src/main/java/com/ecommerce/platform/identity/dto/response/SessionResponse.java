package com.ecommerce.platform.identity.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SessionResponse {
    private String sessionReferenceId;
    private String userReferenceId;
    private String ipAddress;
    private String userAgent;
    private Instant createdAt;
    private Instant lastAccessedAt;
    private Instant expiresAt;
    private boolean active;
}
