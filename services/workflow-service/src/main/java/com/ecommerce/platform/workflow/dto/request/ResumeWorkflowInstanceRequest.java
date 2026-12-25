package com.ecommerce.platform.workflow.dto.request;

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
public class ResumeWorkflowInstanceRequest {
    private String instanceReferenceId;
    private String workflowCode;
    private String businessReferenceId;
    private Map<String, Object> data;
    private String correlationId;
    private String actor;
}
