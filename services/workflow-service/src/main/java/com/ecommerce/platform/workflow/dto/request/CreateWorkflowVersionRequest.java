package com.ecommerce.platform.workflow.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class CreateWorkflowVersionRequest {
    private String referenceId; // Optional: specific version reference ID to branch from

    @NotBlank(message = "Workflow code is required")
    private String workflowCode;

    private String description;
    private String actor;
}
