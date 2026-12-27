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
public class IamAuthAudit {
    private Long id;
    private String referenceId;
    private Long userId;
    private String eventCode;
    private String resultCode;
    private String source;
    private String ipAddress;
    private String userAgent;
    private String correlationId;
    private String metadataJson;
    private String actor; // Null when it was the user of the account
    private Instant createdAt;

    public String getAction() {
        return eventCode;
    }

    public void setAction(String action) {
        this.eventCode = action;
    }

    public String getStatus() {
        return resultCode;
    }

    public void setStatus(String status) {
        this.resultCode = status;
    }

    public String getDetails() {
        return metadataJson;
    }

    public void setDetails(String details) {
        this.metadataJson = details;
    }

    public String getUserReferenceId() {
        return source;
    }

    public void setUserReferenceId(String userReferenceId) {
        this.source = userReferenceId;
    }

    public static class IamAuthAuditBuilder {
        public IamAuthAuditBuilder action(String action) {
            this.eventCode = action;
            return this;
        }

        public IamAuthAuditBuilder status(String status) {
            this.resultCode = status;
            return this;
        }

        public IamAuthAuditBuilder details(String details) {
            this.metadataJson = details;
            return this;
        }

        public IamAuthAuditBuilder userReferenceId(String userReferenceId) {
            this.source = userReferenceId;
            return this;
        }
    }
}
