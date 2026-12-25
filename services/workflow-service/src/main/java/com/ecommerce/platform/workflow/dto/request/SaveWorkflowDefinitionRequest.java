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
public class SaveWorkflowDefinitionRequest {
    private String referenceId; // Optional: If provided, update this draft

    @NotBlank(message = "Workflow code is required")
    private String workflowCode;

    @NotBlank(message = "Workflow name is required")
    private String workflowName;

    private String description;

    @NotNull(message = "Workflow configuration is required")
    private WorkflowConfig configuration;

    private String actor;
}
