package com.ecommerce.platform.identity.domain;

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
public class IamUserSession {
    private Long id;
    private String referenceId;
    private Long userId;
    private String refreshTokenReferenceId;
    private String deviceId;
    private String deviceType;
    private String ipAddress;
    private String userAgent;
    private Instant loginAt;
    private Instant lastActivityAt;
    private Instant logoutAt;
    private Instant expiresAt;
    private String statusCode;
    private String activeCode;
    private Long version;
    private Long createdBy;
    private Instant createdAt;
    private Long updatedBy;
    private Instant updatedAt;

    public boolean isActive() {
        return "ACTIVE".equalsIgnoreCase(statusCode) && "ACTV".equalsIgnoreCase(activeCode);
    }

    public void setActive(boolean active) {
        if (active) {
            this.statusCode = "ACTIVE";
            this.activeCode = "ACTV";
        } else {
            this.statusCode = "REVOKED";
            this.activeCode = "INAC";
            if (this.logoutAt == null) {
                this.logoutAt = Instant.now();
            }
        }
    }

    public Instant getLastAccessedAt() {
        return lastActivityAt != null ? lastActivityAt : loginAt;
    }

    public void setLastAccessedAt(Instant lastAccessedAt) {
        this.lastActivityAt = lastAccessedAt;
    }

    public static class IamUserSessionBuilder {
        public IamUserSessionBuilder active(boolean active) {
            if (active) {
                this.statusCode = "ACTIVE";
                this.activeCode = "ACTV";
            } else {
                this.statusCode = "REVOKED";
                this.activeCode = "INAC";
            }
            return this;
        }

        public IamUserSessionBuilder lastAccessedAt(Instant lastAccessedAt) {
            this.lastActivityAt = lastAccessedAt;
            return this;
        }

        public IamUserSessionBuilder sessionTokenHash(String hash) {
            this.refreshTokenReferenceId = hash;
            return this;
        }

        public IamUserSessionBuilder revokedAt(Instant revokedAt) {
            this.logoutAt = revokedAt;
            return this;
        }
    }
}
