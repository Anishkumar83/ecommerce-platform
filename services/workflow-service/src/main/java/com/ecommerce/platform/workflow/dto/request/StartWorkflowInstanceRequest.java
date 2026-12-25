package com.ecommerce.platform.workflow.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StartWorkflowInstanceRequest {
    @NotBlank(message = "Workflow code is required")
    private String workflowCode;

    private Long workflowVersion; // Optional: null defaults to highest/active version

    @NotBlank(message = "Business reference ID is required")
    private String businessReferenceId; // e.g. PTY20260926...

    @NotBlank(message = "Business type is required")
    private String businessType; // e.g. PARTY, PARTNER, CREATOR, PRODUCT, KYC, PAYMENT

    private Map<String, Object> initialData;

    private String correlationId;
    private String actor;
    private Boolean forceRestart; // If true, allows restarting a previously completed workflow
}
