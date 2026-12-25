package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceAudit;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditSearchRequest;
import com.ecommerce.platform.workflow.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceAuditResponse;
import com.ecommerce.platform.workflow.exception.WorkflowException;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceAuditRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Setter
@NoArgsConstructor
public class WorkflowAuditServiceImpl implements WorkflowAuditService {

    private WorkflowInstanceAuditRepository workflowInstanceAuditRepository;

    @Override
    public PageDto<WorkflowInstanceAuditResponse> searchAudits(WorkflowAuditSearchRequest request) {
        PageResult<WorkflowInstanceAudit> result = workflowInstanceAuditRepository.search(request);
        List<WorkflowInstanceAuditResponse> responses = result.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return PageDto.of(responses, result.getPage(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Override
    public WorkflowInstanceAuditResponse getAudit(WorkflowAuditDetailRequest request) {
        WorkflowInstanceAudit audit;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            audit = workflowInstanceAuditRepository.findByReferenceId(request.getReferenceId())
                    .orElseThrow(() -> new WorkflowException("AUDIT_NOT_FOUND", "Audit record not found for refId: " + request.getReferenceId()));
        } else if (request.getId() != null) {
            audit = workflowInstanceAuditRepository.findById(request.getId())
                    .orElseThrow(() -> new WorkflowException("AUDIT_NOT_FOUND", "Audit record not found for id: " + request.getId()));
        } else {
            throw new IllegalArgumentException("Must provide referenceId or id");
        }
        return mapToResponse(audit);
    }

    private WorkflowInstanceAuditResponse mapToResponse(WorkflowInstanceAudit a) {
        return WorkflowInstanceAuditResponse.builder()
                .id(a.getId())
                .referenceId(a.getReferenceId())
                .workflowInstanceId(a.getWorkflowInstanceId())
                .stateCode(a.getStateCode())
                .eventCode(a.getEventCode())
                .actionCode(a.getActionCode())
                .fromState(a.getFromState())
                .toState(a.getToState())
                .statusCode(a.getStatusCode())
                .taskReferenceId(a.getTaskReferenceId())
                .serviceCode(a.getServiceCode())
                .operationCode(a.getOperationCode())
                .handlerType(a.getHandlerType())
                .attemptNumber(a.getAttemptNumber())
                .startedAt(a.getStartedAt())
                .completedAt(a.getCompletedAt())
                .durationMs(a.getDurationMs())
                .errorCode(a.getErrorCode())
                .errorMessage(a.getErrorMessage())
                .retryable(a.getRetryable())
                .requestMetadata(JsonConverter.toMap(a.getRequestMetadataJson()))
                .responseMetadata(JsonConverter.toMap(a.getResponseMetadataJson()))
                .auditData(JsonConverter.toMap(a.getAuditDataJson()))
                .performedBy(a.getPerformedBy())
                .correlationId(a.getCorrelationId())
                .executionId(a.getExecutionId())
                .createdAt(a.getCreatedAt())
                .build();
    }
}
