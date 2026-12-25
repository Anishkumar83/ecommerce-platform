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
public class FindActiveWorkflowInstanceRequest {
    @NotBlank(message = "Workflow code is required")
    private String workflowCode;

    @NotBlank(message = "Business reference ID is required")
    private String businessReferenceId;
}
