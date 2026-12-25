package com.ecommerce.platform.workflow.dto.request;

import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class UpdateWorkflowDefinitionRequest {
    @NotBlank(message = "Reference ID is required")
    private String referenceId;

    private String workflowName;
    private String description;

    @NotNull(message = "Workflow configuration is required")
    private WorkflowConfig configuration;

    private String actor;
}
