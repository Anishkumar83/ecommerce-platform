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
public class IamLoginAttempt {
    private Long id;
    private String referenceId;
    private Long userId;
    private String username;
    private String attemptType;
    private String resultCode;
    private String failureReasonCode;
    private String ipAddress;
    private String userAgent;
    private Instant attemptedAt;
    private Long createdBy;
    private Instant createdAt;

    public boolean isSuccess() {
        return "SUCCESS".equalsIgnoreCase(resultCode);
    }

    public void setSuccess(boolean success) {
        this.resultCode = success ? "SUCCESS" : "FAILURE";
    }

    public String getFailureReason() {
        return failureReasonCode;
    }

    public void setFailureReason(String failureReason) {
        this.failureReasonCode = failureReason;
    }

    public static class IamLoginAttemptBuilder {
        public IamLoginAttemptBuilder success(boolean success) {
            this.resultCode = success ? "SUCCESS" : "FAILURE";
            return this;
        }

        public IamLoginAttemptBuilder failureReason(String failureReason) {
            this.failureReasonCode = failureReason;
            return this;
        }
    }
}
