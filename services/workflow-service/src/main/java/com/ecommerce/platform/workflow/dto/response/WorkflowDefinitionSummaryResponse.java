package com.ecommerce.platform.workflow.dto.response;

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
public class WorkflowDefinitionSummaryResponse {
    private Long id;
    private String referenceId;
    private String workflowCode;
    private String workflowName;
    private String description;
    private Long version;
    private String statusCode;
    private String activeCode;
    private int totalStates;
    private String initialState;
    private String createdBy;
    private Instant createdAt;
    private Instant updatedAt;
}
