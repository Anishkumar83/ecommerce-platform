package com.ecommerce.platform.workflow.dto.request;

import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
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
public class ValidateWorkflowDefinitionRequest {
    private String referenceId;
    private WorkflowConfig configuration;
}
