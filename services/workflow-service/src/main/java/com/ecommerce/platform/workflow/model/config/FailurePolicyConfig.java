package com.ecommerce.platform.workflow.model.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FailurePolicyConfig {
    private String businessFailure; // e.g. "CORRECTION_REQUIRED", state code or policy
    private String technicalFailure; // e.g. "RETRY", "FAIL"
    private String retryExhausted; // e.g. "MANUAL_REVIEW", "FAIL"
}
