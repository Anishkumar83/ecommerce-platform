package com.ecommerce.platform.workflow.dto.response;

import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkflowDefinitionResponse {
    private Long id;
    private String referenceId;
    private String workflowCode;
    private String workflowName;
    private String description;
    private Long version;
    private String statusCode;
    private String activeCode;
    private WorkflowConfig configuration;
    private int totalStates;
    private int totalTransitions;
    private String createdBy;
    private Instant createdAt;
    private String updatedBy;
    private Instant updatedAt;
}
