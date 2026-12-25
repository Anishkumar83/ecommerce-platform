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
public class RetryTaskRequest {
    @NotBlank(message = "Instance reference ID is required")
    private String instanceReferenceId;

    private String actor;
    private String correlationId;
    private String executionId;
}
