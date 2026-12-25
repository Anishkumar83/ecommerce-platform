package com.ecommerce.platform.workflow.engine;

import com.ecommerce.platform.workflow.constants.ReferenceIdPrefix;
import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceAudit;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceData;
import com.ecommerce.platform.workflow.dto.request.CancelInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ExecuteActionRequest;
import com.ecommerce.platform.workflow.dto.request.ResumeWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.RetryTaskRequest;
import com.ecommerce.platform.workflow.dto.request.SaveInstanceDraftRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.response.TaskExecutionResult;
import com.ecommerce.platform.workflow.engine.executor.WorkflowTaskExecutor;
import com.ecommerce.platform.workflow.engine.executor.WorkflowTaskExecutorResolver;
import com.ecommerce.platform.workflow.exception.InvalidWorkflowTransitionException;
import com.ecommerce.platform.workflow.exception.WorkflowValidationException;
import com.ecommerce.platform.workflow.engine.failure.FailureCategory;
import com.ecommerce.platform.workflow.engine.failure.FailureClassifier;
import com.ecommerce.platform.workflow.engine.retry.BackoffCalculator;
import com.ecommerce.platform.workflow.engine.retry.BackoffDelayer;
import com.ecommerce.platform.workflow.engine.retry.ThreadSleepBackoffDelayer;
import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.FailurePolicyConfig;
import com.ecommerce.platform.workflow.model.config.FieldConfig;
import com.ecommerce.platform.workflow.model.config.FieldValidationConfig;
import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.TransitionConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceAuditRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceDataRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import com.ecommerce.platform.workflow.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Slf4j
@Setter
@NoArgsConstructor
public class WorkflowEngineImpl implements WorkflowEngine {

    private WorkflowInstanceRepository workflowInstanceRepository;
    private WorkflowInstanceDataRepository workflowInstanceDataRepository;
    private WorkflowInstanceAuditRepository workflowInstanceAuditRepository;
    private ConditionEvaluator conditionEvaluator;
    private WorkflowTaskExecutorResolver taskExecutorResolver;
    private BackoffCalculator backoffCalculator = new BackoffCalculator();
    private BackoffDelayer backoffDelayer = new ThreadSleepBackoffDelayer();
    private FailureClassifier failureClassifier = new FailureClassifier();


    @Override
    @Transactional
    public WorkflowInstance start(WorkflowDefinition def, StartWorkflowInstanceRequest req) {
        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        if (config == null || config.getInitialState() == null) {
            throw new WorkflowValidationException("Workflow definition is missing initial state configuration", List.of("initialState is null"));
        }

        String initialStateCode = config.getInitialState();
        StateConfig initialState = config.getState(initialStateCode)
                .orElseThrow(() -> new WorkflowValidationException("Initial state not found in definition: " + initialStateCode, List.of()));

        String instanceRefId = ReferenceIdGenerator.generate(ReferenceIdPrefix.WORKFLOW_INSTANCE);
        Instant now = Instant.now();

        WorkflowInstance instance = WorkflowInstance.builder()
                .referenceId(instanceRefId)
                .workflowDefinitionId(def.getId())
                .workflowCode(def.getWorkflowCode())
                .workflowVersion(def.getVersion())
                .businessReferenceId(req.getBusinessReferenceId())
                .businessType(req.getBusinessType())
                .currentState(initialStateCode)
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .startedBy(req.getActor() != null ? req.getActor() : WorkflowConstants.SYSTEM_USER)
                .startedAt(now)
                .lastActivityAt(now)
                .correlationId(req.getCorrelationId())
                .createdBy(req.getActor() != null ? req.getActor() : WorkflowConstants.SYSTEM_USER)
                .createdAt(now)
                .updatedBy(req.getActor() != null ? req.getActor() : WorkflowConstants.SYSTEM_USER)
                .updatedAt(now)
                .version(0L)
                .build();

        instance = workflowInstanceRepository.save(instance);
        log.info("Started workflow instance [refId={}, workflow={}, businessRef={}]",
                instanceRefId, def.getWorkflowCode(), req.getBusinessReferenceId());

        // Save initial payload data if provided
        if (req.getInitialData() != null && !req.getInitialData().isEmpty()) {
            saveStateData(instance.getId(), initialStateCode, req.getInitialData(), instance.getStartedBy());
        }

        // Record audit
        recordAudit(instance.getId(), initialStateCode, "WORKFLOW_STARTED", "START", null, initialStateCode,
                "SUCCESS", null, null, null, 1, 0L, null, null, false,
                req.getInitialData(), null, instance.getStartedBy(), req.getCorrelationId(), null, null);

        // If the initial state is an INITIAL pseudo-state, auto-advance immediately to its target state
        if (WorkflowConstants.STATE_TYPE_INITIAL.equalsIgnoreCase(initialState.getStateType())) {
            List<TransitionConfig> transitions = initialState.getTransitions();
            if (transitions != null && !transitions.isEmpty()) {
                TransitionConfig firstTransition = transitions.get(0);
                String targetStateCode = firstTransition.getToState();
                StateConfig targetState = config.getState(targetStateCode).orElse(null);
                if (targetState != null) {
                    log.info("Auto-advancing workflow instance [refId={}] from INITIAL state '{}' -> '{}'",
                            instanceRefId, initialStateCode, targetStateCode);
                    instance.setCurrentState(targetStateCode);
                    applyStateStatus(instance, targetState);
                    workflowInstanceRepository.update(instance);
                    recordAudit(instance.getId(), initialStateCode, "STATE_TRANSITION",
                            firstTransition.getActionCode() != null ? firstTransition.getActionCode() : "AUTO",
                            initialStateCode, targetStateCode, "SUCCESS", null, null, null,
                            1, 0L, null, null, false, null, null,
                            instance.getStartedBy(), req.getCorrelationId(), null, null);
                    // If targetState is SYSTEM_TASK, trigger it
                    if (WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(targetState.getStateType())) {
                        processSystemTaskState(instance, config, targetState, req.getCorrelationId(), null);
                    }
                }
            }
        } else if (WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(initialState.getStateType())) {
            processSystemTaskState(instance, config, initialState, req.getCorrelationId(), null);
        }

        return instance;
    }

    @Override
    @Transactional
    public WorkflowInstance executeAction(WorkflowInstance instance, WorkflowDefinition def, ExecuteActionRequest req) {
        if (!WorkflowConstants.INST_STATUS_IN_PROGRESS.equalsIgnoreCase(instance.getStatusCode())
                && !WorkflowConstants.INST_STATUS_PAUSED.equalsIgnoreCase(instance.getStatusCode())) {
            throw new InvalidWorkflowTransitionException(instance.getCurrentState(), req.getActionCode(),
                    "Cannot execute action when instance is in status: " + instance.getStatusCode());
        }

        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        String currentStateCode = instance.getCurrentState();
        StateConfig currentState = config.getState(currentStateCode)
                .orElseThrow(() -> new InvalidWorkflowTransitionException(currentStateCode, req.getActionCode(),
                        "Current state '" + currentStateCode + "' is not defined in workflow schema"));

        // Validate form fields submitted for the current state
        if (req.getData() != null && currentState.getFields() != null) {
            validateFields(currentState.getFields(), req.getData());
        }

        // Save state data
        Map<String, Object> updatedStateData = req.getData() != null ? req.getData() : Collections.emptyMap();
        saveStateData(instance.getId(), currentStateCode, updatedStateData, req.getActor());

        // Gather accumulated data across all states up to this point
        Map<String, Object> accumulatedData = getExecutionContext(instance);

        // Find candidate transitions for this action
        List<TransitionConfig> transitions = getTransitionsForAction(currentState, req.getActionCode());
        if (transitions.isEmpty()) {
            // Also check top-level transitions or wildcard transitions
            transitions = getTransitionsForAction(currentState, "*");
        }

        if (transitions.isEmpty()) {
            throw new InvalidWorkflowTransitionException(currentStateCode, req.getActionCode(),
                    "No transition defined for action '" + req.getActionCode() + "' from state '" + currentStateCode + "'");
        }

        // Evaluate conditions in order of priority (lower number = higher priority)
        TransitionConfig matchedTransition = null;
        for (TransitionConfig t : transitions) {
            if (conditionEvaluator.evaluate(t.getCondition(), accumulatedData, req.getActionCode())) {
                matchedTransition = t;
                break;
            }
        }

        if (matchedTransition == null) {
            throw new InvalidWorkflowTransitionException(currentStateCode, req.getActionCode(),
                    "Condition evaluation failed for all candidate transitions from state '" + currentStateCode + "'");
        }

        String targetStateCode = matchedTransition.getToState();
        StateConfig targetState = config.getState(targetStateCode)
                .orElseThrow(() -> new InvalidWorkflowTransitionException(currentStateCode, req.getActionCode(),
                        "Target state '" + targetStateCode + "' is not defined"));

        log.info("Transitioning instance [refId={}] from state '{}' -> '{}' on action '{}'",
                instance.getReferenceId(), currentStateCode, targetStateCode, req.getActionCode());

        // Audit the transition
        recordAudit(instance.getId(), currentStateCode, "STATE_TRANSITION", req.getActionCode(),
                currentStateCode, targetStateCode, "SUCCESS", null, null, null, 1, 0L, null, null, false,
                req.getData(), Map.of("targetState", targetStateCode), req.getActor(), req.getCorrelationId(),
                req.getExecutionId(), req.getIpAddress());

        // Update instance to new state
        instance.setCurrentState(targetStateCode);
        applyStateStatus(instance, targetState);
        instance.setUpdatedBy(req.getActor() != null ? req.getActor() : WorkflowConstants.SYSTEM_USER);
        workflowInstanceRepository.update(instance);

        // If target state is SYSTEM_TASK, execute it automatically
        if (WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(targetState.getStateType())) {
            processSystemTaskState(instance, config, targetState, req.getCorrelationId(), req.getExecutionId());
        }

        return instance;
    }

    @Override
    @Transactional
    public WorkflowInstance saveDraft(WorkflowInstance instance, SaveInstanceDraftRequest req) {
        if (req.getData() != null && !req.getData().isEmpty()) {
            saveStateData(instance.getId(), instance.getCurrentState(), req.getData(), req.getActor());
        }

        instance.setLastActivityAt(Instant.now());
        instance.setStatusCode(WorkflowConstants.INST_STATUS_PAUSED);
        instance.setUpdatedBy(req.getActor() != null ? req.getActor() : WorkflowConstants.SYSTEM_USER);
        workflowInstanceRepository.update(instance);

        recordAudit(instance.getId(), instance.getCurrentState(), "DRAFT_SAVED", "SAVE_DRAFT",
                instance.getCurrentState(), instance.getCurrentState(), "SUCCESS", null, null, null, 1, 0L,
                null, null, false, req.getData(), null, req.getActor(), null, null, null);

        log.info("Saved draft state data for instance [refId={}, state={}]", instance.getReferenceId(), instance.getCurrentState());
        return instance;
    }

    @Override
    @Transactional
    public WorkflowInstance resume(WorkflowInstance instance, ResumeWorkflowInstanceRequest req) {
        String currentStatus = instance.getStatusCode();
        if (WorkflowConstants.INST_STATUS_COMPLETED.equalsIgnoreCase(currentStatus)
                || WorkflowConstants.INST_STATUS_CANCELLED.equalsIgnoreCase(currentStatus)
                || WorkflowConstants.INST_STATUS_FAILED.equalsIgnoreCase(currentStatus)
                || WorkflowConstants.INST_STATUS_EXPIRED.equalsIgnoreCase(currentStatus)) {
            throw new InvalidWorkflowTransitionException(instance.getCurrentState(), "RESUME",
                    "Cannot resume workflow instance in terminal status: " + currentStatus);
        }

        if (req.getData() != null && !req.getData().isEmpty()) {
            saveStateData(instance.getId(), instance.getCurrentState(), req.getData(), req.getActor());
        }

        boolean statusChanged = false;
        if (WorkflowConstants.INST_STATUS_PAUSED.equalsIgnoreCase(currentStatus)
                || WorkflowConstants.INST_STATUS_NOT_STARTED.equalsIgnoreCase(currentStatus)) {
            instance.setStatusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS);
            statusChanged = true;
        }

        Instant now = Instant.now();
        instance.setLastActivityAt(now);
        instance.setUpdatedBy(req.getActor() != null ? req.getActor() : WorkflowConstants.SYSTEM_USER);
        workflowInstanceRepository.update(instance);

        recordAudit(instance.getId(), instance.getCurrentState(), "WORKFLOW_RESUMED", "RESUME",
                instance.getCurrentState(), instance.getCurrentState(), "SUCCESS", null, null, null, 1, 0L,
                null, null, false, req.getData(), Map.of("previousStatus", currentStatus, "statusChanged", statusChanged),
                req.getActor(), req.getCorrelationId(), null, null);

        log.info("Resumed workflow instance [refId={}, state={}, previousStatus={}, status={}]",
                instance.getReferenceId(), instance.getCurrentState(), currentStatus, instance.getStatusCode());
        return instance;
    }

    @Override
    @Transactional
    public WorkflowInstance retryTask(WorkflowInstance instance, WorkflowDefinition def, RetryTaskRequest req) {
        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        String currentStateCode = instance.getCurrentState();
        StateConfig currentState = config.getState(currentStateCode)
                .orElseThrow(() -> new InvalidWorkflowTransitionException("State not found: " + currentStateCode));

        if (!WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(currentState.getStateType())) {
            throw new InvalidWorkflowTransitionException("Cannot retry non-system task state: " + currentStateCode);
        }

        instance.setStatusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS);
        workflowInstanceRepository.update(instance);

        processSystemTaskState(instance, config, currentState, req.getCorrelationId(), req.getExecutionId());
        return instance;
    }

    @Override
    @Transactional
    public WorkflowInstance cancel(WorkflowInstance instance, CancelInstanceRequest req) {
        instance.setStatusCode(WorkflowConstants.INST_STATUS_CANCELLED);
        instance.setCompletedAt(Instant.now());
        instance.setUpdatedBy(req.getActor() != null ? req.getActor() : WorkflowConstants.SYSTEM_USER);
        workflowInstanceRepository.update(instance);

        recordAudit(instance.getId(), instance.getCurrentState(), "WORKFLOW_CANCELLED", "CANCEL",
                instance.getCurrentState(), null, "SUCCESS", null, null, null, 1, 0L, null, null, false,
                Map.of("reason", req.getReason() != null ? req.getReason() : "User requested cancellation"),
                null, req.getActor(), null, null, null);

        log.info("Cancelled workflow instance [refId={}, reason={}]", instance.getReferenceId(), req.getReason());
        return instance;
    }

    private void processSystemTaskState(WorkflowInstance instance, WorkflowConfig config, StateConfig state,
                                       String correlationId, String executionId) {
        processSystemTaskState(instance, config, state, correlationId, executionId, new HashSet<>());
    }

    private void processSystemTaskState(WorkflowInstance instance, WorkflowConfig config, StateConfig state,
                                       String correlationId, String executionId, Set<String> visitedStates) {
        if (visitedStates == null) {
            visitedStates = new HashSet<>();
        }
        if (!visitedStates.add(state.getStateCode())) {
            log.error("Cycle detected in system task execution: state '{}' already visited in this chain for instance {}",
                    state.getStateCode(), instance.getReferenceId());
            instance.setStatusCode(WorkflowConstants.INST_STATUS_FAILED);
            instance.setCompletedAt(Instant.now());
            workflowInstanceRepository.update(instance);
            recordAudit(instance.getId(), state.getStateCode(), "WORKFLOW_INSTANCE_FAILED", "FAIL",
                    state.getStateCode(), null, WorkflowConstants.INST_STATUS_FAILED, null,
                    null, null, null, 1, 0L, "CYCLE_DETECTED", "Cycle detected in system task execution chain", false,
                    null, null, WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);
            return;
        }

        if (state.getExecution() == null) {
            log.warn("System task state '{}' has no execution config", state.getStateCode());
            return;
        }

        String handlerType = state.getExecution().getHandlerType();
        Optional<WorkflowTaskExecutor> executorOpt = taskExecutorResolver.resolve(handlerType);

        if (executorOpt.isEmpty()) {
            log.error("No task executor found for handlerType '{}'", handlerType);
            TaskExecutionResult errResult = TaskExecutionResult.failure("UNKNOWN_HANDLER",
                    "No task executor found for handlerType: " + handlerType, false, 0L);
            handleFailureRouting(instance, config, state, FailureCategory.PERMANENT_TECHNICAL, errResult, 1, correlationId, executionId, visitedStates);
            return;
        }

        WorkflowTaskExecutor executor = executorOpt.get();
        RetryPolicyConfig retryPolicy = state.getRetryPolicy();
        boolean retryEnabled = retryPolicy == null || retryPolicy.getEnabled() == null || retryPolicy.getEnabled();
        int maxAttempts = (retryPolicy != null && retryEnabled && retryPolicy.getMaxAttempts() > 0)
                ? retryPolicy.getMaxAttempts()
                : 1;

        String idempotencyKey = "IDEMP-" + instance.getReferenceId() + "-" + state.getStateCode();
        Map<String, Object> accumulatedData = getExecutionContext(instance);

        int attempt = 1;
        TaskExecutionResult lastResult = null;
        FailureCategory lastCategory = null;
        boolean succeeded = false;

        while (attempt <= maxAttempts) {
            String taskRef = ReferenceIdGenerator.generate(ReferenceIdPrefix.TASK_EXECUTION);
            String eventCode = (attempt == 1) ? "SYSTEM_TASK_STARTED" : "SYSTEM_TASK_RETRY_STARTED";
            String actionCode = (attempt == 1) ? "EXECUTE" : "RETRY";

            recordAudit(instance.getId(), state.getStateCode(), eventCode, actionCode,
                    state.getStateCode(), null, "IN_PROGRESS", taskRef,
                    state.getExecution().getServiceCode(), state.getExecution().getOperationCode(),
                    state.getExecution().getHandlerType(), attempt, 0L, null, null, false,
                    state.getExecution().getPayloadTemplate(), null,
                    WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);

            TaskExecutionResult result = executor.execute(state.getExecution(), accumulatedData, correlationId, idempotencyKey);
            lastResult = result;

            if (result.isSuccess()) {
                succeeded = true;
                log.info("System task '{}' succeeded on attempt {} for instance {}",
                        state.getStateCode(), attempt, instance.getReferenceId());

                recordAudit(instance.getId(), state.getStateCode(), "SYSTEM_TASK_SUCCEEDED", actionCode,
                        state.getStateCode(), null, "SUCCESS", taskRef,
                        state.getExecution().getServiceCode(), state.getExecution().getOperationCode(),
                        state.getExecution().getHandlerType(), attempt, result.getDurationMs(), null, null, false,
                        state.getExecution().getPayloadTemplate(), result.getResponseData(),
                        WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);

                if (result.getResponseData() != null && !result.getResponseData().isEmpty()) {
                    saveStateData(instance.getId(), state.getStateCode(), result.getResponseData(), WorkflowConstants.SYSTEM_USER);
                }

                autoAdvanceSystemTask(instance, config, state, correlationId, executionId, visitedStates);
                break;
            } else {
                lastCategory = failureClassifier.classify(result, retryPolicy);

                log.warn("System task '{}' attempt {} failed for instance [refId={}]: category={}, errorCode={}, message={}",
                        state.getStateCode(), attempt, instance.getReferenceId(), lastCategory, result.getErrorCode(), result.getErrorMessage());

                recordAudit(instance.getId(), state.getStateCode(), "SYSTEM_TASK_ATTEMPT_FAILED", actionCode,
                        state.getStateCode(), null, "FAILED", taskRef,
                        state.getExecution().getServiceCode(), state.getExecution().getOperationCode(),
                        state.getExecution().getHandlerType(), attempt, result.getDurationMs(),
                        result.getErrorCode(), result.getErrorMessage(), lastCategory.isRetryable(),
                        state.getExecution().getPayloadTemplate(), result.getResponseData(),
                        WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);

                if (lastCategory.isRetryable() && attempt < maxAttempts) {
                    long delayMs = backoffCalculator.calculateDelay(retryPolicy, attempt);

                    recordAudit(instance.getId(), state.getStateCode(), "SYSTEM_TASK_RETRY_SCHEDULED", "SCHEDULE_RETRY",
                            state.getStateCode(), null, "SCHEDULED", taskRef,
                            state.getExecution().getServiceCode(), state.getExecution().getOperationCode(),
                            state.getExecution().getHandlerType(), attempt, delayMs,
                            result.getErrorCode(), "Retry scheduled with delay " + delayMs + " ms",
                            true, Map.of("nextAttempt", attempt + 1, "delayMs", delayMs), null,
                            WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);

                    try {
                        backoffDelayer.delay(delayMs);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        log.warn("System task retry delay interrupted for instance {}", instance.getReferenceId());
                        break;
                    }
                    attempt++;
                } else {
                    if (lastCategory.isRetryable() && attempt >= maxAttempts) {
                        log.warn("Retries exhausted ({} attempts) for system task '{}' on instance {}",
                                maxAttempts, state.getStateCode(), instance.getReferenceId());

                        recordAudit(instance.getId(), state.getStateCode(), "SYSTEM_TASK_RETRIES_EXHAUSTED", "RETRY_EXHAUSTED",
                                state.getStateCode(), null, "EXHAUSTED", taskRef,
                                state.getExecution().getServiceCode(), state.getExecution().getOperationCode(),
                                state.getExecution().getHandlerType(), attempt, result.getDurationMs(),
                                result.getErrorCode(), "Retries exhausted after " + attempt + " attempts: " + result.getErrorMessage(),
                                false, null, null, WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);
                    }
                    break;
                }
            }
        }

        if (!succeeded) {
            handleFailureRouting(instance, config, state, lastCategory, lastResult, attempt, correlationId, executionId, visitedStates);
        }
    }

    private void handleFailureRouting(WorkflowInstance instance, WorkflowConfig config, StateConfig state,
                                       FailureCategory category, TaskExecutionResult result, int attempt,
                                       String correlationId, String executionId, Set<String> visitedStates) {
        FailurePolicyConfig failurePolicy = state.getFailurePolicy();
        String targetStateCode = null;

        if (category == FailureCategory.BUSINESS_FAILURE || category == FailureCategory.VALIDATION_FAILURE) {
            if (failurePolicy != null && failurePolicy.getBusinessFailure() != null) {
                targetStateCode = failurePolicy.getBusinessFailure();
            } else if (failurePolicy != null && failurePolicy.getTechnicalFailure() != null) {
                targetStateCode = failurePolicy.getTechnicalFailure();
            }
        } else if (category == FailureCategory.AUTH_FAILURE || category == FailureCategory.PERMANENT_TECHNICAL) {
            if (failurePolicy != null && failurePolicy.getTechnicalFailure() != null) {
                targetStateCode = failurePolicy.getTechnicalFailure();
            }
        } else if (category == FailureCategory.TRANSIENT_TECHNICAL) {
            if (failurePolicy != null && failurePolicy.getRetryExhausted() != null) {
                targetStateCode = failurePolicy.getRetryExhausted();
            } else if (failurePolicy != null && failurePolicy.getTechnicalFailure() != null) {
                targetStateCode = failurePolicy.getTechnicalFailure();
            }
        } else {
            if (failurePolicy != null && failurePolicy.getTechnicalFailure() != null) {
                targetStateCode = failurePolicy.getTechnicalFailure();
            }
        }

        if (targetStateCode != null && !"FAIL".equalsIgnoreCase(targetStateCode)) {
            Optional<StateConfig> targetStateOpt = config.getState(targetStateCode);
            if (targetStateOpt.isPresent()) {
                StateConfig targetState = targetStateOpt.get();
                log.info("Routing failed system task instance [refId={}] from state '{}' to '{}' on category '{}'",
                        instance.getReferenceId(), state.getStateCode(), targetStateCode, category);

                recordAudit(instance.getId(), state.getStateCode(), "WORKFLOW_FAILURE_ROUTED", "ROUTE_FAILURE",
                        state.getStateCode(), targetStateCode, "ROUTED", null,
                        state.getExecution() != null ? state.getExecution().getServiceCode() : null,
                        state.getExecution() != null ? state.getExecution().getOperationCode() : null,
                        state.getExecution() != null ? state.getExecution().getHandlerType() : null,
                        attempt, result != null ? result.getDurationMs() : 0L,
                        result != null ? result.getErrorCode() : null,
                        result != null ? result.getErrorMessage() : null,
                        false,
                        Map.of("failureCategory", category != null ? category.name() : "UNKNOWN"),
                        Map.of("targetState", targetStateCode),
                        WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);

                instance.setCurrentState(targetStateCode);
                applyStateStatus(instance, targetState);
                workflowInstanceRepository.update(instance);

                if (WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(targetState.getStateType())) {
                    processSystemTaskState(instance, config, targetState, correlationId, executionId, visitedStates);
                }
                return;
            }
        }

        log.warn("System task failed with category '{}' and no recovery state configured. Marking instance [refId={}] as FAILED",
                category, instance.getReferenceId());

        instance.setStatusCode(WorkflowConstants.INST_STATUS_FAILED);
        instance.setCompletedAt(Instant.now());
        workflowInstanceRepository.update(instance);

        recordAudit(instance.getId(), state.getStateCode(), "WORKFLOW_INSTANCE_FAILED", "FAIL",
                state.getStateCode(), null, WorkflowConstants.INST_STATUS_FAILED, null,
                state.getExecution() != null ? state.getExecution().getServiceCode() : null,
                state.getExecution() != null ? state.getExecution().getOperationCode() : null,
                state.getExecution() != null ? state.getExecution().getHandlerType() : null,
                attempt, result != null ? result.getDurationMs() : 0L,
                result != null ? result.getErrorCode() : null,
                result != null ? result.getErrorMessage() : null,
                false,
                Map.of("failureCategory", category != null ? category.name() : "UNKNOWN"),
                null, WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);
    }

    private void autoAdvanceSystemTask(WorkflowInstance instance, WorkflowConfig config, StateConfig state,
                                       String correlationId, String executionId, Set<String> visitedStates) {
        List<TransitionConfig> transitions = state.getTransitions();
        if (transitions == null || transitions.isEmpty()) {
            return;
        }

        Map<String, Object> accumulated = getExecutionContext(instance);
        TransitionConfig matched = null;
        for (TransitionConfig t : transitions) {
            if (conditionEvaluator.evaluate(t.getCondition(), accumulated, "*")) {
                matched = t;
                break;
            }
        }

        if (matched != null) {
            String nextStateCode = matched.getToState();
            StateConfig nextState = config.getState(nextStateCode).orElse(null);
            if (nextState != null) {
                log.info("Auto-advancing system task instance [refId={}] to next state '{}'",
                        instance.getReferenceId(), nextStateCode);

                recordAudit(instance.getId(), state.getStateCode(), "STATE_TRANSITION", "AUTO",
                        state.getStateCode(), nextStateCode, "SUCCESS", null, null, null, 1, 0L,
                        null, null, false, null, null, WorkflowConstants.SYSTEM_USER, correlationId, executionId, null);

                instance.setCurrentState(nextStateCode);
                applyStateStatus(instance, nextState);
                workflowInstanceRepository.update(instance);

                // Recursively chain if the next state is also a SYSTEM_TASK!
                if (WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(nextState.getStateType())) {
                    processSystemTaskState(instance, config, nextState, correlationId, executionId, visitedStates);
                }
            }
        }
    }

    private void applyStateStatus(WorkflowInstance instance, StateConfig targetState) {
        String stateType = targetState.getStateType();
        if (WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS.equalsIgnoreCase(stateType)) {
            instance.setStatusCode(WorkflowConstants.INST_STATUS_COMPLETED);
            instance.setCompletedAt(Instant.now());
        } else if (WorkflowConstants.STATE_TYPE_TERMINAL_REJECT.equalsIgnoreCase(stateType)) {
            instance.setStatusCode(WorkflowConstants.INST_STATUS_FAILED);
            instance.setCompletedAt(Instant.now());
        } else if (WorkflowConstants.STATE_TYPE_WAIT.equalsIgnoreCase(stateType)) {
            instance.setStatusCode(WorkflowConstants.INST_STATUS_PAUSED);
        } else {
            instance.setStatusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS);
        }
    }

    private List<TransitionConfig> getTransitionsForAction(StateConfig state, String actionCode) {
        if (state.getTransitions() == null) return Collections.emptyList();
        List<TransitionConfig> filtered = new ArrayList<>();
        for (TransitionConfig t : state.getTransitions()) {
            if ("*".equals(t.getActionCode()) || actionCode.equalsIgnoreCase(t.getActionCode())) {
                filtered.add(t);
            }
        }
        filtered.sort(Comparator.comparingInt(TransitionConfig::getPriority));
        return filtered;
    }

    private void validateFields(List<FieldConfig> fields, Map<String, Object> data) {
        List<String> errors = new ArrayList<>();
        for (FieldConfig f : fields) {
            Object val = data.get(f.getFieldCode());
            if (f.isRequired() && (val == null || String.valueOf(val).isBlank())) {
                errors.add("Field '" + f.getFieldName() + "' (" + f.getFieldCode() + ") is required");
            }
            if (val != null && f.getValidation() != null) {
                FieldValidationConfig v = f.getValidation();
                if (v.getPattern() != null && !v.getPattern().isBlank()) {
                    if (!String.valueOf(val).matches(v.getPattern())) {
                        errors.add(v.getCustomErrorMessage() != null ? v.getCustomErrorMessage()
                                : "Field '" + f.getFieldName() + "' does not match required format");
                    }
                }
            }
        }
        if (!errors.isEmpty()) {
            throw new WorkflowValidationException("Form validation failed for state", errors);
        }
    }

    private void saveStateData(Long instanceId, String stateCode, Map<String, Object> data, String actor) {
        Optional<WorkflowInstanceData> existing = workflowInstanceDataRepository.findByInstanceIdAndStateCode(instanceId, stateCode);
        Map<String, Object> merged = new HashMap<>();
        if (existing.isPresent()) {
            merged.putAll(JsonConverter.toMap(existing.get().getDataJson()));
        }
        merged.putAll(data);

        WorkflowInstanceData record = WorkflowInstanceData.builder()
                .referenceId(existing.map(WorkflowInstanceData::getReferenceId).orElse(ReferenceIdGenerator.generate(ReferenceIdPrefix.WORKFLOW_DATA)))
                .workflowInstanceId(instanceId)
                .stateCode(stateCode)
                .dataJson(JsonConverter.toJson(merged))
                .createdBy(existing.map(WorkflowInstanceData::getCreatedBy).orElse(actor != null ? actor : WorkflowConstants.SYSTEM_USER))
                .updatedBy(actor != null ? actor : WorkflowConstants.SYSTEM_USER)
                .build();

        workflowInstanceDataRepository.upsert(record);
    }

    @Override
    public Map<String, Object> getAccumulatedData(Long instanceId) {
        List<WorkflowInstanceData> dataList = workflowInstanceDataRepository.findAllByInstanceId(instanceId);
        Map<String, Object> accumulated = new HashMap<>();
        for (WorkflowInstanceData d : dataList) {
            accumulated.putAll(JsonConverter.toMap(d.getDataJson()));
        }
        return accumulated;
    }

    /**
     * Accumulated form/task data plus the instance's own business-key fields
     * (businessReferenceId, businessType, workflowInstanceReferenceId), so that
     * SYSTEM_TASK payloadTemplates and DECISION/transition conditions can reference
     * ${businessReferenceId} to know which domain entity they're operating on.
     * Previously these were not available to any state, meaning a SYSTEM_TASK had no
     * way to know which business entity it was acting on -- see
     * docs/GAPS_AND_IMPROVEMENTS.md F2.
     */
    private Map<String, Object> getExecutionContext(WorkflowInstance instance) {
        Map<String, Object> data = new HashMap<>(getAccumulatedData(instance.getId()));
        data.putIfAbsent("businessReferenceId", instance.getBusinessReferenceId());
        data.putIfAbsent("businessType", instance.getBusinessType());
        data.putIfAbsent("workflowInstanceReferenceId", instance.getReferenceId());
        return data;
    }

    private void recordAudit(Long instanceId, String stateCode, String eventCode, String actionCode,
                             String fromState, String toState, String statusCode, String taskRef,
                             String serviceCode, String operationCode, int attempt, Long durationMs,
                             String errorCode, String errorMessage, boolean retryable,
                             Object reqMeta, Object respMeta, String actor, String corrId,
                             String execId, String ipAddress) {
        recordAudit(instanceId, stateCode, eventCode, actionCode, fromState, toState, statusCode, taskRef,
                serviceCode, operationCode, null, attempt, durationMs, errorCode, errorMessage, retryable,
                reqMeta, respMeta, actor, corrId, execId, ipAddress);
    }

    private void recordAudit(Long instanceId, String stateCode, String eventCode, String actionCode,
                             String fromState, String toState, String statusCode, String taskRef,
                             String serviceCode, String operationCode, String handlerType, int attempt, Long durationMs,
                             String errorCode, String errorMessage, boolean retryable,
                             Object reqMeta, Object respMeta, String actor, String corrId,
                             String execId, String ipAddress) {
        WorkflowInstanceAudit audit = WorkflowInstanceAudit.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.WORKFLOW_AUDIT))
                .workflowInstanceId(instanceId)
                .stateCode(stateCode)
                .eventCode(eventCode)
                .actionCode(actionCode)
                .fromState(fromState)
                .toState(toState)
                .statusCode(statusCode)
                .taskReferenceId(taskRef)
                .serviceCode(serviceCode)
                .operationCode(operationCode)
                .handlerType(handlerType)
                .attemptNumber(attempt)
                .durationMs(durationMs)
                .errorCode(errorCode)
                .errorMessage(errorMessage)
                .retryable(retryable)
                .requestMetadataJson(JsonConverter.toJson(reqMeta))
                .responseMetadataJson(JsonConverter.toJson(respMeta))
                .auditDataJson("{}")
                .performedBy(actor != null ? actor : WorkflowConstants.SYSTEM_USER)
                .correlationId(corrId)
                .executionId(execId)
                .ipAddress(ipAddress)
                .build();

        workflowInstanceAuditRepository.save(audit);
    }
}
