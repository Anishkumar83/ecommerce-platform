package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceAudit;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceData;
import com.ecommerce.platform.workflow.dto.request.CancelInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ExecuteActionRequest;
import com.ecommerce.platform.workflow.dto.request.FindActiveWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ResumeWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.RetryTaskRequest;
import com.ecommerce.platform.workflow.dto.request.SaveInstanceDraftRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceSearchRequest;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceAuditResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceSummaryResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowStatsResponse;
import com.ecommerce.platform.workflow.engine.ConditionEvaluator;
import com.ecommerce.platform.workflow.engine.WorkflowEngine;
import com.ecommerce.platform.workflow.exception.WorkflowDefinitionNotFoundException;
import com.ecommerce.platform.workflow.exception.WorkflowInstanceNotFoundException;
import com.ecommerce.platform.workflow.exception.WorkflowValidationException;
import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowDefinitionRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceAuditRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceDataRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Setter
@NoArgsConstructor
public class WorkflowInstanceServiceImpl implements WorkflowInstanceService {

    private WorkflowInstanceRepository workflowInstanceRepository;
    private WorkflowDefinitionRepository workflowDefinitionRepository;
    private WorkflowInstanceDataRepository workflowInstanceDataRepository;
    private WorkflowInstanceAuditRepository workflowInstanceAuditRepository;
    private WorkflowEngine workflowEngine;
    private ConditionEvaluator conditionEvaluator;

    @Override
    @Transactional
    public WorkflowInstanceResponse startInstance(StartWorkflowInstanceRequest request) {
        log.info("Starting workflow instance for [workflowCode='{}', businessRef='{}']",
                request.getWorkflowCode(), request.getBusinessReferenceId());

        // 1. Idempotency Check: Return existing active instance if one is already in flight
        Optional<WorkflowInstance> activeOpt = workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode(
                request.getBusinessReferenceId(), request.getWorkflowCode());
        if (activeOpt.isPresent()) {
            WorkflowInstance existing = activeOpt.get();
            log.info("Active workflow instance already exists [refId='{}', status='{}'] for [workflowCode='{}', businessRef='{}']. Returning existing instance.",
                    existing.getReferenceId(), existing.getStatusCode(), request.getWorkflowCode(), request.getBusinessReferenceId());

            WorkflowDefinition def = workflowDefinitionRepository.findById(existing.getWorkflowDefinitionId())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + existing.getWorkflowDefinitionId()));

            WorkflowInstanceResponse response = buildInstanceResponse(existing, def);
            response.setCreated(false);
            response.setResumed(false);
            return response;
        }

        // 2. Restart Policy: Verify if previous instance is terminal completed
        Optional<WorkflowInstance> latestOpt = workflowInstanceRepository.findByBusinessReferenceIdAndWorkflowCode(
                request.getBusinessReferenceId(), request.getWorkflowCode());
        if (latestOpt.isPresent()) {
            WorkflowInstance latest = latestOpt.get();
            if (WorkflowConstants.INST_STATUS_COMPLETED.equalsIgnoreCase(latest.getStatusCode())
                    && !Boolean.TRUE.equals(request.getForceRestart())) {
                log.warn("Attempted to start workflow '{}' for entity '{}' which is already COMPLETED (instance ref '{}').",
                        request.getWorkflowCode(), request.getBusinessReferenceId(), latest.getReferenceId());
                throw new WorkflowValidationException(
                        "Workflow '" + request.getWorkflowCode() + "' is already completed for business entity '" +
                                request.getBusinessReferenceId() + "'. Explicit restart required.",
                        List.of("Existing completed instance: " + latest.getReferenceId())
                );
            }
        }

        // 3. Resolve Definition
        WorkflowDefinition def;
        if (request.getWorkflowVersion() != null) {
            def = workflowDefinitionRepository.findByWorkflowCodeAndVersion(request.getWorkflowCode(), request.getWorkflowVersion())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found: " + request.getWorkflowCode() + " v" + request.getWorkflowVersion()));
        } else {
            def = workflowDefinitionRepository.findLatestActiveByWorkflowCode(request.getWorkflowCode())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("No active workflow definition found for: " + request.getWorkflowCode()));
        }

        // 4. Start workflow with concurrency race handling
        WorkflowInstance instance;
        try {
            instance = workflowEngine.start(def, request);
        } catch (Exception ex) {
            if (isUniqueConstraintViolation(ex)) {
                log.warn("Concurrent start conflict caught for [workflowCode='{}', businessRef='{}']. Fetching concurrently created instance.",
                        request.getWorkflowCode(), request.getBusinessReferenceId());
                Optional<WorkflowInstance> concurrentActive = workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode(
                        request.getBusinessReferenceId(), request.getWorkflowCode());
                if (concurrentActive.isPresent()) {
                    WorkflowInstance existing = concurrentActive.get();
                    WorkflowInstanceResponse response = buildInstanceResponse(existing, def);
                    response.setCreated(false);
                    response.setResumed(false);
                    return response;
                }
            }
            throw ex;
        }

        WorkflowInstanceResponse response = buildInstanceResponse(instance, def);
        response.setCreated(true);
        response.setResumed(false);
        return response;
    }

    @Override
    @Transactional
    public WorkflowInstanceResponse resumeInstance(ResumeWorkflowInstanceRequest request) {
        log.info("Resuming workflow instance [refId='{}', businessRef='{}', workflowCode='{}']",
                request.getInstanceReferenceId(), request.getBusinessReferenceId(), request.getWorkflowCode());

        WorkflowInstance instance;
        if (request.getInstanceReferenceId() != null && !request.getInstanceReferenceId().isBlank()) {
            instance = workflowInstanceRepository.findByReferenceId(request.getInstanceReferenceId())
                    .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found: " + request.getInstanceReferenceId()));
        } else if (request.getBusinessReferenceId() != null && request.getWorkflowCode() != null) {
            instance = workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode(
                    request.getBusinessReferenceId(), request.getWorkflowCode())
                    .orElseThrow(() -> new WorkflowInstanceNotFoundException(
                            "No active workflow instance found to resume for businessRef: " + request.getBusinessReferenceId() + " and workflow: " + request.getWorkflowCode()));
        } else {
            throw new IllegalArgumentException("Must provide either instanceReferenceId or businessReferenceId+workflowCode to resume");
        }

        WorkflowDefinition def = workflowDefinitionRepository.findById(instance.getWorkflowDefinitionId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + instance.getWorkflowDefinitionId()));

        WorkflowInstance updated = workflowEngine.resume(instance, request);
        WorkflowInstanceResponse response = buildInstanceResponse(updated, def);
        response.setCreated(false);
        response.setResumed(true);
        return response;
    }

    @Override
    public WorkflowInstanceResponse findActiveInstance(FindActiveWorkflowInstanceRequest request) {
        log.info("Finding active workflow instance for [workflowCode='{}', businessRef='{}']",
                request.getWorkflowCode(), request.getBusinessReferenceId());

        WorkflowInstance instance = workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode(
                request.getBusinessReferenceId(), request.getWorkflowCode())
                .orElseThrow(() -> new WorkflowInstanceNotFoundException(
                        "No active workflow instance found for businessRef: " + request.getBusinessReferenceId() + " and workflow: " + request.getWorkflowCode()));

        WorkflowDefinition def = workflowDefinitionRepository.findById(instance.getWorkflowDefinitionId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + instance.getWorkflowDefinitionId()));

        WorkflowInstanceResponse response = buildInstanceResponse(instance, def);
        response.setCreated(false);
        response.setResumed(false);
        return response;
    }

    @Override
    @Transactional
    public WorkflowInstanceResponse executeAction(ExecuteActionRequest request) {
        log.info("Executing action '{}' for instance [refId='{}']", request.getActionCode(), request.getInstanceReferenceId());

        WorkflowInstance instance = workflowInstanceRepository.findByReferenceId(request.getInstanceReferenceId())
                .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found: " + request.getInstanceReferenceId()));

        WorkflowDefinition def = workflowDefinitionRepository.findById(instance.getWorkflowDefinitionId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + instance.getWorkflowDefinitionId()));

        WorkflowInstance updated = workflowEngine.executeAction(instance, def, request);
        return buildInstanceResponse(updated, def);
    }

    @Override
    @Transactional
    public WorkflowInstanceResponse saveDraft(SaveInstanceDraftRequest request) {
        log.info("Saving draft for instance [refId='{}']", request.getInstanceReferenceId());

        WorkflowInstance instance = workflowInstanceRepository.findByReferenceId(request.getInstanceReferenceId())
                .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found: " + request.getInstanceReferenceId()));

        WorkflowDefinition def = workflowDefinitionRepository.findById(instance.getWorkflowDefinitionId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + instance.getWorkflowDefinitionId()));

        WorkflowInstance updated = workflowEngine.saveDraft(instance, request);
        return buildInstanceResponse(updated, def);
    }

    @Override
    public WorkflowInstanceResponse getInstance(WorkflowInstanceDetailRequest request) {
        WorkflowInstance instance;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            instance = workflowInstanceRepository.findByReferenceId(request.getReferenceId())
                    .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found: " + request.getReferenceId()));
        } else if (request.getBusinessReferenceId() != null && request.getWorkflowCode() != null) {
            instance = workflowInstanceRepository.findByBusinessReferenceIdAndWorkflowCode(request.getBusinessReferenceId(), request.getWorkflowCode())
                    .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found for businessRef: " + request.getBusinessReferenceId()));
        } else if (request.getId() != null) {
            instance = workflowInstanceRepository.findById(request.getId())
                    .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found for id: " + request.getId()));
        } else {
            throw new IllegalArgumentException("Must provide referenceId, businessReferenceId+workflowCode, or id");
        }

        WorkflowDefinition def = workflowDefinitionRepository.findById(instance.getWorkflowDefinitionId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + instance.getWorkflowDefinitionId()));

        return buildInstanceResponse(instance, def);
    }

    @Override
    public PageDto<WorkflowInstanceSummaryResponse> searchInstances(WorkflowInstanceSearchRequest request) {
        PageResult<WorkflowInstance> result = workflowInstanceRepository.search(request);
        List<WorkflowInstanceSummaryResponse> summaries = result.getContent().stream()
                .map(this::mapToSummary)
                .collect(Collectors.toList());

        return PageDto.of(summaries, result.getPage(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Override
    @Transactional
    public WorkflowInstanceResponse retryTask(RetryTaskRequest request) {
        log.info("Retrying task for instance [refId='{}']", request.getInstanceReferenceId());

        WorkflowInstance instance = workflowInstanceRepository.findByReferenceId(request.getInstanceReferenceId())
                .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found: " + request.getInstanceReferenceId()));

        WorkflowDefinition def = workflowDefinitionRepository.findById(instance.getWorkflowDefinitionId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + instance.getWorkflowDefinitionId()));

        WorkflowInstance updated = workflowEngine.retryTask(instance, def, request);
        return buildInstanceResponse(updated, def);
    }

    @Override
    @Transactional
    public WorkflowInstanceResponse cancelInstance(CancelInstanceRequest request) {
        log.info("Cancelling instance [refId='{}']", request.getInstanceReferenceId());

        WorkflowInstance instance = workflowInstanceRepository.findByReferenceId(request.getInstanceReferenceId())
                .orElseThrow(() -> new WorkflowInstanceNotFoundException("Workflow instance not found: " + request.getInstanceReferenceId()));

        WorkflowDefinition def = workflowDefinitionRepository.findById(instance.getWorkflowDefinitionId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Definition not found for instance: " + instance.getWorkflowDefinitionId()));

        WorkflowInstance updated = workflowEngine.cancel(instance, request);
        return buildInstanceResponse(updated, def);
    }

    @Override
    public WorkflowStatsResponse getInstanceStats() {
        long totalDefs = workflowDefinitionRepository.countTotal();
        long activeDefs = workflowDefinitionRepository.countByActiveCode(WorkflowConstants.ACTIVE);
        long draftDefs = workflowDefinitionRepository.countByStatusCode(WorkflowConstants.DEF_STATUS_DRAFT);
        long pubDefs = workflowDefinitionRepository.countByStatusCode(WorkflowConstants.DEF_STATUS_PUBLISHED);

        long totalInst = workflowInstanceRepository.countTotal();
        long inProgInst = workflowInstanceRepository.countByStatusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS);
        long compInst = workflowInstanceRepository.countByStatusCode(WorkflowConstants.INST_STATUS_COMPLETED);
        long failInst = workflowInstanceRepository.countByStatusCode(WorkflowConstants.INST_STATUS_FAILED);
        long pausedInst = workflowInstanceRepository.countByStatusCode(WorkflowConstants.INST_STATUS_PAUSED);

        Map<String, Long> statusDist = workflowInstanceRepository.getStatusDistribution();
        Map<String, Long> wfDist = workflowInstanceRepository.getWorkflowDistribution();

        return WorkflowStatsResponse.builder()
                .totalDefinitions(totalDefs)
                .activeDefinitions(activeDefs)
                .draftDefinitions(draftDefs)
                .publishedDefinitions(pubDefs)
                .totalInstances(totalInst)
                .inProgressInstances(inProgInst)
                .completedInstances(compInst)
                .failedInstances(failInst)
                .pausedInstances(pausedInst)
                .statusDistribution(statusDist)
                .workflowDistribution(wfDist)
                .dailyRuns(workflowInstanceRepository.getDailyRuns())
                .build();
    }

    private WorkflowInstanceResponse buildInstanceResponse(WorkflowInstance instance, WorkflowDefinition def) {
        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        String currentStateCode = instance.getCurrentState();
        StateConfig currentStateConfig = config != null ? config.getState(currentStateCode).orElse(null) : null;

        // Current state data
        Optional<WorkflowInstanceData> currentDataOpt = workflowInstanceDataRepository.findByInstanceIdAndStateCode(instance.getId(), currentStateCode);
        Map<String, Object> currentStateData = currentDataOpt.map(d -> JsonConverter.toMap(d.getDataJson())).orElse(Collections.emptyMap());

        // Accumulated data across all states
        Map<String, Object> accumulatedData = workflowEngine.getAccumulatedData(instance.getId());

        // Available actions from currentStateConfig
        List<ActionConfig> availableActions = new ArrayList<>();
        if (currentStateConfig != null && currentStateConfig.getActions() != null
                && (WorkflowConstants.INST_STATUS_IN_PROGRESS.equalsIgnoreCase(instance.getStatusCode())
                || WorkflowConstants.INST_STATUS_PAUSED.equalsIgnoreCase(instance.getStatusCode()))) {
            availableActions.addAll(currentStateConfig.getActions());
        }

        // Recent audit events
        List<WorkflowInstanceAudit> recentAudits = workflowInstanceAuditRepository.findRecentByInstanceId(instance.getId(), 20);
        List<WorkflowInstanceAuditResponse> auditResponses = recentAudits.stream()
                .map(this::mapToAuditResponse)
                .collect(Collectors.toList());

        return WorkflowInstanceResponse.builder()
                .id(instance.getId())
                .referenceId(instance.getReferenceId())
                .workflowDefinitionId(instance.getWorkflowDefinitionId())
                .workflowCode(instance.getWorkflowCode())
                .workflowVersion(instance.getWorkflowVersion())
                .businessReferenceId(instance.getBusinessReferenceId())
                .businessType(instance.getBusinessType())
                .currentState(instance.getCurrentState())
                .statusCode(instance.getStatusCode())
                .activeCode(instance.getActiveCode())
                .startedBy(instance.getStartedBy())
                .startedAt(instance.getStartedAt())
                .lastActivityAt(instance.getLastActivityAt())
                .completedAt(instance.getCompletedAt())
                .correlationId(instance.getCorrelationId())
                .version(instance.getVersion())
                .createdAt(instance.getCreatedAt())
                .updatedAt(instance.getUpdatedAt())
                .currentStateConfig(currentStateConfig)
                .availableActions(availableActions)
                .currentStateData(currentStateData)
                .accumulatedData(accumulatedData)
                .recentAudit(auditResponses)
                .build();
    }

    private WorkflowInstanceSummaryResponse mapToSummary(WorkflowInstance inst) {
        return WorkflowInstanceSummaryResponse.builder()
                .id(inst.getId())
                .referenceId(inst.getReferenceId())
                .workflowCode(inst.getWorkflowCode())
                .workflowVersion(inst.getWorkflowVersion())
                .businessReferenceId(inst.getBusinessReferenceId())
                .businessType(inst.getBusinessType())
                .currentState(inst.getCurrentState())
                .statusCode(inst.getStatusCode())
                .activeCode(inst.getActiveCode())
                .startedBy(inst.getStartedBy())
                .startedAt(inst.getStartedAt())
                .lastActivityAt(inst.getLastActivityAt())
                .completedAt(inst.getCompletedAt())
                .correlationId(inst.getCorrelationId())
                .build();
    }

    private WorkflowInstanceAuditResponse mapToAuditResponse(WorkflowInstanceAudit a) {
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

    private boolean isUniqueConstraintViolation(Throwable ex) {
        Throwable curr = ex;
        while (curr != null) {
            String name = curr.getClass().getSimpleName();
            String msg = curr.getMessage() != null ? curr.getMessage().toLowerCase() : "";
            if (name.contains("DuplicateKey") || name.contains("ConstraintViolation") || name.contains("DataIntegrityViolation")
                    || msg.contains("duplicate key") || msg.contains("uq_workflow_inst_active_entity") || msg.contains("unique constraint")) {
                return true;
            }
            curr = curr.getCause();
        }
        return false;
    }
}
