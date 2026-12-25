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
public class WorkflowInstanceSummaryResponse {
    private Long id;
    private String referenceId;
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
}
