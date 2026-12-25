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
public class IamRefreshToken {
    private Long id;
    private String referenceId;
    private Long userId;
    private String tokenHash;
    private Instant issuedAt;
    private Instant expiresAt;
    private Instant revokedAt;
    private String statusCode;
    private String activeCode;
    private String clientType;
    private String deviceId;
    private String ipAddress;
    private String userAgent;
    private Long version;
    private Long createdBy;
    private Instant createdAt;
    private Long updatedBy;
    private Instant updatedAt;

    // Helper compatibility methods
    public boolean isRevoked() {
        return "REVOKED".equalsIgnoreCase(statusCode) || revokedAt != null;
    }

    public void setRevoked(boolean revoked) {
        if (revoked) {
            this.statusCode = "REVOKED";
            this.activeCode = "INAC";
            if (this.revokedAt == null) {
                this.revokedAt = Instant.now();
            }
        } else {
            this.statusCode = "ACTIVE";
            this.activeCode = "ACTV";
            this.revokedAt = null;
        }
    }

    public String getDeviceInfo() {
        return deviceId;
    }

    public void setDeviceInfo(String deviceInfo) {
        this.deviceId = deviceInfo;
    }

    public static class IamRefreshTokenBuilder {
        public IamRefreshTokenBuilder deviceInfo(String deviceInfo) {
            this.deviceId = deviceInfo;
            return this;
        }

        public IamRefreshTokenBuilder revoked(boolean revoked) {
            if (revoked) {
                this.statusCode = "REVOKED";
                this.activeCode = "INAC";
            } else {
                this.statusCode = "ACTIVE";
                this.activeCode = "ACTV";
            }
            return this;
        }

        public IamRefreshTokenBuilder replacedByTokenHash(String ignored) {
            return this;
        }
    }
}
