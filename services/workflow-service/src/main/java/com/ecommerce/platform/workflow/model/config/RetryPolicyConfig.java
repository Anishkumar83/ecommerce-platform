package com.ecommerce.platform.workflow.model.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RetryPolicyConfig {
    @Builder.Default
    private Boolean enabled = true;
    private int maxAttempts;
    private long initialIntervalMs;
    private double multiplier;
    private long maxIntervalMs;
    private String strategy; // e.g. FIXED, EXPONENTIAL_BACKOFF, LINEAR_BACKOFF, IMMEDIATE
    private List<String> retryableErrorCodes;
    private List<String> nonRetryableErrorCodes;
    @Builder.Default
    private Boolean jitter = false;
}

