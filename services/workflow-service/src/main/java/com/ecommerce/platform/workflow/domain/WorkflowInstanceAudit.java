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
public class WorkflowInstanceAudit {
    private Long id;
    private String referenceId;
    private Long workflowInstanceId;
    private String stateCode;
    private String eventCode;
    private String actionCode;
    private String fromState;
    private String toState;
    private String statusCode;
    private String taskReferenceId;
    private String serviceCode;
    private String operationCode;
    private String handlerType;
    private Integer attemptNumber;
    private Instant startedAt;
    private Instant completedAt;
    private Long durationMs;
    private String errorCode;
    private String errorMessage;
    private Boolean retryable;
    private String requestMetadataJson;
    private String responseMetadataJson;
    private String auditDataJson;
    private String performedBy;
    private String correlationId;
    private String executionId;
    private String ipAddress;
    private Instant createdAt;
}
