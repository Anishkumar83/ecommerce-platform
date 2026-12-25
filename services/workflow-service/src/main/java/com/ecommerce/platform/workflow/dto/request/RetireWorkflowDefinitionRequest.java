package com.ecommerce.platform.workflow.dto.request;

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
public class RetireWorkflowDefinitionRequest {
    private String referenceId;
    private String workflowCode;
    private Long version;
    private String actor;
    private String reason;
}
