package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.dto.request.SimulateWorkflowRequest;
import com.ecommerce.platform.workflow.dto.response.SimulationStepDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowSimulationResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.engine.ConditionEvaluator;
import com.ecommerce.platform.workflow.engine.WorkflowValidator;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.TransitionConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowDefinitionRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Setter
@NoArgsConstructor
public class WorkflowSimulatorServiceImpl implements WorkflowSimulatorService {

    private WorkflowDefinitionRepository workflowDefinitionRepository;
    private ConditionEvaluator conditionEvaluator;
    private WorkflowValidator workflowValidator;

    @Override
    public WorkflowSimulationResponse simulate(SimulateWorkflowRequest request) {
        log.info("Starting workflow dry-run simulation");

        WorkflowConfig config = resolveConfiguration(request);
        if (config == null) {
            return WorkflowSimulationResponse.builder()
                    .completed(false)
                    .errors(List.of("No workflow configuration could be resolved for simulation"))
                    .build();
        }

        // Validate basic integrity
        WorkflowValidationResponse valResult = workflowValidator.validate(config);
        if (!valResult.isValid()) {
            return WorkflowSimulationResponse.builder()
                    .completed(false)
                    .errors(valResult.getErrors())
                    .build();
        }

        List<String> path = new ArrayList<>();
        List<SimulationStepDto> steps = new ArrayList<>();
        List<String> logs = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        Map<String, Object> accumulatedData = new HashMap<>();

        if (request.getInitialData() != null) {
            accumulatedData.putAll(request.getInitialData());
        }

        String currentStateCode = config.getInitialState();
        path.add(currentStateCode);
        logs.add("Simulator initialized at initial state: " + currentStateCode);

        int actionIndex = 0;
        List<SimulateWorkflowRequest.SimulationActionStep> actionSteps = request.getActionSequence() != null
                ? request.getActionSequence() : Collections.emptyList();

        int maxIterations = 50; // Safeguard against infinite loops
        int iteration = 0;

        while (iteration++ < maxIterations) {
            Optional<StateConfig> stateOpt = config.getState(currentStateCode);
            if (stateOpt.isEmpty()) {
                errors.add("Current state not found in configuration: " + currentStateCode);
                break;
            }

            StateConfig currentState = stateOpt.get();
            String stateType = currentState.getStateType();

            // Check if terminal
            if (WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS.equalsIgnoreCase(stateType)) {
                logs.add("Reached TERMINAL_SUCCESS state: " + currentStateCode);
                return buildResult(true, currentStateCode, "COMPLETED", path, steps, accumulatedData, logs, errors);
            }
            if (WorkflowConstants.STATE_TYPE_TERMINAL_REJECT.equalsIgnoreCase(stateType)) {
                logs.add("Reached TERMINAL_REJECT state: " + currentStateCode);
                return buildResult(true, currentStateCode, "FAILED", path, steps, accumulatedData, logs, errors);
            }

            // If SYSTEM_TASK and autoRunSystemTasks is enabled
            if (WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(stateType) && request.isAutoRunSystemTasks()) {
                logs.add("Auto-executing simulated system task in state: " + currentStateCode);
                Map<String, Object> mockResponse = Map.of(
                        currentStateCode + "_status", "SUCCESS",
                        currentStateCode + "_timestamp", System.currentTimeMillis()
                );
                accumulatedData.putAll(mockResponse);

                // Auto-advance
                TransitionConfig autoTrans = findMatchingTransition(currentState, "*", accumulatedData);
                if (autoTrans == null) {
                    logs.add("No transition found from system task state: " + currentStateCode);
                    break;
                }

                steps.add(SimulationStepDto.builder()
                        .stepNumber(steps.size() + 1)
                        .fromState(currentStateCode)
                        .actionCode("*")
                        .toState(autoTrans.getToState())
                        .stateType(stateType)
                        .transitionMatched(true)
                        .matchedCondition(autoTrans.getCondition() != null ? autoTrans.getCondition().getConditionType() : "DEFAULT")
                        .inputData(new HashMap<>(accumulatedData))
                        .outputData(mockResponse)
                        .logMessage("Simulated system task success -> transition to " + autoTrans.getToState())
                        .build());

                currentStateCode = autoTrans.getToState();
                path.add(currentStateCode);
                continue;
            }

            // Human / Input / Decision state: requires action from actionSequence
            if (actionIndex >= actionSteps.size()) {
                logs.add("Simulation stopped at state '" + currentStateCode + "': waiting for further user action");
                break;
            }

            SimulateWorkflowRequest.SimulationActionStep stepAction = actionSteps.get(actionIndex++);
            String actionCode = stepAction.getActionCode();
            if (stepAction.getStepData() != null) {
                accumulatedData.putAll(stepAction.getStepData());
            }

            TransitionConfig matched = findMatchingTransition(currentState, actionCode, accumulatedData);
            if (matched == null) {
                errors.add("No valid transition found for action '" + actionCode + "' from state '" + currentStateCode + "'");
                break;
            }

            steps.add(SimulationStepDto.builder()
                    .stepNumber(steps.size() + 1)
                    .fromState(currentStateCode)
                    .actionCode(actionCode)
                    .toState(matched.getToState())
                    .stateType(stateType)
                    .transitionMatched(true)
                    .matchedCondition(matched.getCondition() != null ? matched.getCondition().getConditionType() : "DEFAULT")
                    .inputData(stepAction.getStepData())
                    .outputData(new HashMap<>(accumulatedData))
                    .logMessage("Executed action '" + actionCode + "' -> transition to " + matched.getToState())
                    .build());

            currentStateCode = matched.getToState();
            path.add(currentStateCode);
            logs.add("Transitioned to: " + currentStateCode);
        }

        if (iteration >= maxIterations) {
            warningsOrErrors(errors, "Simulation stopped: maximum iteration limit (50) reached");
        }

        boolean completed = errors.isEmpty() && isTerminal(config, currentStateCode);
        String finalStatus = completed ? "COMPLETED" : "IN_PROGRESS";
        return buildResult(completed, currentStateCode, finalStatus, path, steps, accumulatedData, logs, errors);
    }

    private boolean isTerminal(WorkflowConfig config, String stateCode) {
        return config.getState(stateCode)
                .map(s -> WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS.equalsIgnoreCase(s.getStateType())
                        || WorkflowConstants.STATE_TYPE_TERMINAL_REJECT.equalsIgnoreCase(s.getStateType()))
                .orElse(false);
    }

    private TransitionConfig findMatchingTransition(StateConfig state, String actionCode, Map<String, Object> data) {
        if (state.getTransitions() == null) return null;
        List<TransitionConfig> candidates = new ArrayList<>();
        for (TransitionConfig t : state.getTransitions()) {
            if ("*".equals(t.getActionCode()) || actionCode.equalsIgnoreCase(t.getActionCode())) {
                candidates.add(t);
            }
        }
        candidates.sort(Comparator.comparingInt(TransitionConfig::getPriority));

        for (TransitionConfig c : candidates) {
            if (conditionEvaluator.evaluate(c.getCondition(), data, actionCode)) {
                return c;
            }
        }
        return null;
    }

    private WorkflowConfig resolveConfiguration(SimulateWorkflowRequest req) {
        if (req.getConfiguration() != null) {
            return req.getConfiguration();
        }
        if (req.getWorkflowDefinitionReferenceId() != null) {
            return workflowDefinitionRepository.findByReferenceId(req.getWorkflowDefinitionReferenceId())
                    .map(d -> JsonConverter.fromJson(d.getConfigurationJson(), WorkflowConfig.class))
                    .orElse(null);
        }
        if (req.getWorkflowCode() != null) {
            return workflowDefinitionRepository.findLatestActiveByWorkflowCode(req.getWorkflowCode())
                    .map(d -> JsonConverter.fromJson(d.getConfigurationJson(), WorkflowConfig.class))
                    .orElse(null);
        }
        return null;
    }

    private WorkflowSimulationResponse buildResult(boolean completed, String finalState, String finalStatus,
                                                  List<String> path, List<SimulationStepDto> steps,
                                                  Map<String, Object> accumulatedData, List<String> logs,
                                                  List<String> errors) {
        return WorkflowSimulationResponse.builder()
                .completed(completed)
                .finalState(finalState)
                .finalStatus(finalStatus)
                .path(path)
                .steps(steps)
                .accumulatedData(accumulatedData)
                .executionLogs(logs)
                .errors(errors)
                .build();
    }

    private void warningsOrErrors(List<String> errors, String msg) {
        errors.add(msg);
    }
}
