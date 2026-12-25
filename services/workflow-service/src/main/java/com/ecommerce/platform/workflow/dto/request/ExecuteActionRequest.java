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
public class ExecuteActionRequest {
    @NotBlank(message = "Instance reference ID is required")
    private String instanceReferenceId;

    @NotBlank(message = "Action code is required")
    private String actionCode;

    private Map<String, Object> data;

    private String actor;
    private String correlationId;
    private String executionId;
    private String ipAddress;
}
