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
public class IamPasswordReset {
    private Long id;
    private String referenceId;
    private Long userId;
    private String tokenHash;
    private Instant expiresAt;
    private Instant usedAt;
    private String statusCode;
    private String activeCode;
    private Instant createdAt;
    private Long createdBy;

    public boolean isUsed() {
        return "USED".equalsIgnoreCase(statusCode) || usedAt != null;
    }

    public void setUsed(boolean used) {
        if (used) {
            this.statusCode = "USED";
            this.activeCode = "INAC";
            if (this.usedAt == null) {
                this.usedAt = Instant.now();
            }
        } else {
            this.statusCode = "ACTIVE";
            this.activeCode = "ACTV";
            this.usedAt = null;
        }
    }

    public static class IamPasswordResetBuilder {
        public IamPasswordResetBuilder used(boolean used) {
            if (used) {
                this.statusCode = "USED";
                this.activeCode = "INAC";
            } else {
                this.statusCode = "ACTIVE";
                this.activeCode = "ACTV";
            }
            return this;
        }
    }
}
