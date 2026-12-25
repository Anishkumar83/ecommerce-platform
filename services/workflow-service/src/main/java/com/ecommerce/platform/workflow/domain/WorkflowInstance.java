package com.ecommerce.platform.workflow.domain;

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
public class WorkflowInstance {
    private Long id;
    private String referenceId;
    private Long workflowDefinitionId;
    private String workflowCode;
    private Long workflowVersion;
    private String businessReferenceId;
    private String businessType;
    private String currentState;
    private String statusCode;
    private String activeCode;
    private String startedBy;
    private Instant startedAt;
    private Instant lastActivityAt;
    private Instant completedAt;
    private String correlationId;
    private Long version;
    private String createdBy;
    private Instant createdAt;
    private String updatedBy;
    private Instant updatedAt;
}
