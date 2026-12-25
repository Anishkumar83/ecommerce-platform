package com.ecommerce.platform.workflow.engine;

import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.ConditionConfig;
import com.ecommerce.platform.workflow.model.config.FailurePolicyConfig;
import com.ecommerce.platform.workflow.model.config.FieldConfig;
import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.TransitionConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;

@Slf4j
@Component
public class WorkflowValidator {

    public static final Set<String> ALLOWED_SERVICES = Set.of(
            "PARTY_SERVICE",
            "IDENTITY_SERVICE",
            "PAYMENT_SERVICE",
            "ORDER_SERVICE",
            "KYC_SERVICE",
            "NOTIFICATION_SERVICE",
            "DOCUMENT_SERVICE",
            "PARTNER_SERVICE",
            "WORKFLOW_SERVICE"
    );

    public static final Set<String> ALLOWED_RETRY_STRATEGIES = Set.of(
            "FIXED", "EXPONENTIAL_BACKOFF", "LINEAR_BACKOFF", "IMMEDIATE"
    );


    public static final Set<String> ALLOWED_STATE_TYPES = Set.of(
            WorkflowConstants.STATE_TYPE_INITIAL,
            WorkflowConstants.STATE_TYPE_INPUT,
            WorkflowConstants.STATE_TYPE_SYSTEM_TASK,
            WorkflowConstants.STATE_TYPE_DECISION,
            WorkflowConstants.STATE_TYPE_HUMAN_REVIEW,
            WorkflowConstants.STATE_TYPE_WAIT,
            WorkflowConstants.STATE_TYPE_FORK,
            WorkflowConstants.STATE_TYPE_JOIN,
            WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS,
            WorkflowConstants.STATE_TYPE_TERMINAL_REJECT
    );

    public static final Set<String> ALLOWED_CONDITION_TYPES = Set.of(
            "EXPRESSION", "EQUALS", "NOT_EQUALS", "GREATER_THAN", "LESS_THAN", "CONTAINS", "ALWAYS_TRUE"
    );

    public WorkflowValidationResponse validate(WorkflowConfig config) {
        List<String> errors = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        if (config == null) {
            errors.add("Workflow configuration cannot be null");
            return WorkflowValidationResponse.builder().valid(false).errors(errors).warnings(warnings).build();
        }

        // 1. Workflow Metadata Validation
        if (config.getWorkflowCode() == null || config.getWorkflowCode().isBlank()) {
            errors.add("Workflow code is required");
        } else if (!config.getWorkflowCode().matches("^[A-Za-z0-9_-]+$")) {
            errors.add("Workflow code contains invalid characters. Use alphanumeric characters, hyphens, and underscores only.");
        }

        if (config.getWorkflowName() == null || config.getWorkflowName().isBlank()) {
            errors.add("Workflow name is required");
        }

        if (config.getVersion() != null && config.getVersion() <= 0) {
            errors.add("Workflow version must be greater than 0");
        }

        if (config.getStates() == null || config.getStates().isEmpty()) {
            errors.add("Workflow must define at least one state");
            return WorkflowValidationResponse.builder().valid(false).errors(errors).warnings(warnings).build();
        }

        // 2. State Codes Uniqueness & Properties
        Set<String> stateCodes = new HashSet<>();
        Set<String> lowerCaseStateCodes = new HashSet<>();
        List<StateConfig> startStates = new ArrayList<>();

        for (StateConfig state : config.getStates()) {
            if (state.getStateCode() == null || state.getStateCode().isBlank()) {
                errors.add("All states must have a non-empty stateCode");
                continue;
            }
            String code = state.getStateCode().trim();
            if (!lowerCaseStateCodes.add(code.toLowerCase())) {
                errors.add("Duplicate stateCode detected: '" + code + "'");
            }
            stateCodes.add(code);

            if (state.getStateName() == null || state.getStateName().isBlank()) {
                errors.add("State '" + code + "' is missing required stateName");
            }

            if (state.getStateType() == null || state.getStateType().isBlank()) {
                errors.add("State '" + code + "' is missing required stateType");
            } else if (!ALLOWED_STATE_TYPES.contains(state.getStateType().toUpperCase())) {
                errors.add("State '" + code + "' has invalid stateType: '" + state.getStateType() + "'");
            } else if (WorkflowConstants.STATE_TYPE_INITIAL.equalsIgnoreCase(state.getStateType())) {
                startStates.add(state);
            }
        }

        // 3. Exactly one START state validation
        String effectiveInitialState = config.getInitialState();
        if (startStates.size() > 1) {
            errors.add("Multiple START states detected: exactly one start state is allowed (found " + startStates.size() + ")");
        } else if (startStates.size() == 1) {
            String startCode = startStates.get(0).getStateCode();
            if (effectiveInitialState == null || effectiveInitialState.isBlank()) {
                effectiveInitialState = startCode;
                config.setInitialState(startCode);
            } else if (!effectiveInitialState.equalsIgnoreCase(startCode)) {
                errors.add("Declared initialState '" + effectiveInitialState + "' does not match START state '" + startCode + "'");
            }
        } else {
            // No state explicitly marked as INITIAL
            if (effectiveInitialState == null || effectiveInitialState.isBlank()) {
                errors.add("Workflow must define exactly one START state (stateType 'INITIAL') or specify an initialState");
            } else if (!stateCodes.contains(effectiveInitialState)) {
                errors.add("Initial state '" + effectiveInitialState + "' is not present in the states list");
            }
        }

        // 4. Transitions Collection & Validation
        List<TransitionConfig> allTransitions = new ArrayList<>();
        Map<String, List<TransitionConfig>> outgoingByState = new HashMap<>();
        Map<String, List<TransitionConfig>> incomingByState = new HashMap<>();

        for (String sc : stateCodes) {
            outgoingByState.put(sc, new ArrayList<>());
            incomingByState.put(sc, new ArrayList<>());
        }

        for (StateConfig state : config.getStates()) {
            String sc = state.getStateCode();
            if (state.getTransitions() != null) {
                for (TransitionConfig t : state.getTransitions()) {
                    if (t.getFromState() == null || t.getFromState().isBlank()) {
                        t.setFromState(sc);
                    }
                    allTransitions.add(t);
                    if (outgoingByState.containsKey(t.getFromState())) {
                        outgoingByState.get(t.getFromState()).add(t);
                    }
                    if (incomingByState.containsKey(t.getToState())) {
                        incomingByState.get(t.getToState()).add(t);
                    }
                }
            }

            // Validate Fields in state
            if (state.getFields() != null) {
                Set<String> fieldCodes = new HashSet<>();
                for (FieldConfig field : state.getFields()) {
                    if (field.getFieldCode() == null || field.getFieldCode().isBlank()) {
                        errors.add("Field in state '" + sc + "' has an empty fieldCode");
                    } else if (!fieldCodes.add(field.getFieldCode().toLowerCase())) {
                        errors.add("Duplicate fieldCode '" + field.getFieldCode() + "' in state '" + sc + "'");
                    }
                }
            }

            // Validate Actions in state
            if (state.getActions() != null) {
                Set<String> actionCodes = new HashSet<>();
                for (ActionConfig action : state.getActions()) {
                    if (action.getActionCode() == null || action.getActionCode().isBlank()) {
                        errors.add("Action in state '" + sc + "' has an empty actionCode");
                    } else if (!actionCodes.add(action.getActionCode().toLowerCase())) {
                        errors.add("Duplicate actionCode '" + action.getActionCode() + "' in state '" + sc + "'");
                    }
                    if (action.getTargetState() != null && !action.getTargetState().isBlank() && !stateCodes.contains(action.getTargetState())) {
                        errors.add("Action '" + action.getActionCode() + "' in state '" + sc + "' references non-existent targetState: '" + action.getTargetState() + "'");
                    }
                }
            }

            // 5. System Task Validation (Service allowlisting & arbitrary URL restriction)
            if (WorkflowConstants.STATE_TYPE_SYSTEM_TASK.equalsIgnoreCase(state.getStateType())) {
                if (state.getExecution() == null) {
                    errors.add("System task state '" + sc + "' must have execution configuration");
                } else {
                    String sCode = state.getExecution().getServiceCode();
                    String handlerType = state.getExecution().getHandlerType();
                    String endpoint = state.getExecution().getEndpoint();

                    if ((sCode == null || sCode.isBlank()) && (handlerType == null || handlerType.isBlank()) && (endpoint == null || endpoint.isBlank())) {
                        errors.add("System task state '" + sc + "' must configure serviceCode or handlerType");
                    }

                    if (sCode != null && !sCode.isBlank() && !ALLOWED_SERVICES.contains(sCode.toUpperCase())) {
                        errors.add("System task '" + sc + "' references unregistered serviceCode '" + sCode + "'. Only allowlisted services are permitted.");
                    }

                    if (endpoint != null && (endpoint.toLowerCase().startsWith("http://") || endpoint.toLowerCase().startsWith("https://"))) {
                        // Reject arbitrary external URLs - workflow tasks must route to internal registered services
                        errors.add("Arbitrary external URL execution is prohibited in state '" + sc + "'. Use registered serviceCode instead.");
                    }
                }
            }

            // 6. Decision State Validation
            if (WorkflowConstants.STATE_TYPE_DECISION.equalsIgnoreCase(state.getStateType())) {
                List<TransitionConfig> out = state.getTransitions() != null ? state.getTransitions() : List.of();
                if (out.size() < 2) {
                    warnings.add("Decision state '" + sc + "' should define at least two conditional branches (found " + out.size() + ")");
                }
                for (TransitionConfig dt : out) {
                    if (dt.getCondition() != null) {
                        ConditionConfig c = dt.getCondition();
                        if (c.getConditionType() != null && !ALLOWED_CONDITION_TYPES.contains(c.getConditionType().toUpperCase())) {
                            errors.add("Decision state '" + sc + "' transition to '" + dt.getToState() + "' has invalid conditionType: '" + c.getConditionType() + "'");
                        }
                    }
                }
            }

            // 7. Fork & Join Validation
            if (WorkflowConstants.STATE_TYPE_FORK.equalsIgnoreCase(state.getStateType())) {
                List<TransitionConfig> out = state.getTransitions() != null ? state.getTransitions() : List.of();
                if (out.size() < 2) {
                    warnings.add("Fork state '" + sc + "' should branch to at least 2 parallel states");
                }
            }

            if (WorkflowConstants.STATE_TYPE_JOIN.equalsIgnoreCase(state.getStateType())) {
                if ("N_OF_M".equalsIgnoreCase(state.getJoinStrategy())) {
                    if (state.getJoinThreshold() == null || state.getJoinThreshold() <= 0) {
                        errors.add("Join state '" + sc + "' with N_OF_M strategy must specify a positive joinThreshold");
                    }
                }
            }

            // 8. Retry Policy Validation
            if (state.getRetryPolicy() != null) {
                RetryPolicyConfig rp = state.getRetryPolicy();
                if (rp.getEnabled() == null || rp.getEnabled()) {
                    if (rp.getMaxAttempts() < 1) {
                        errors.add("State '" + sc + "' retryPolicy maxAttempts must be at least 1");
                    } else if (rp.getMaxAttempts() > 10) {
                        errors.add("State '" + sc + "' retryPolicy maxAttempts cannot exceed 10 (bounded retries required)");
                    }
                    if (rp.getInitialIntervalMs() < 0) {
                        errors.add("State '" + sc + "' retryPolicy initialIntervalMs cannot be negative");
                    }
                    if (rp.getMultiplier() < 1.0 && rp.getMultiplier() > 0) {
                        errors.add("State '" + sc + "' retryPolicy multiplier must be at least 1.0");
                    }
                    if (rp.getMaxIntervalMs() > 0 && rp.getInitialIntervalMs() > 0 && rp.getMaxIntervalMs() < rp.getInitialIntervalMs()) {
                        errors.add("State '" + sc + "' retryPolicy maxIntervalMs cannot be less than initialIntervalMs");
                    }
                    if (rp.getStrategy() != null && !rp.getStrategy().isBlank()
                            && !ALLOWED_RETRY_STRATEGIES.contains(rp.getStrategy().toUpperCase())) {
                        errors.add("State '" + sc + "' retryPolicy has invalid strategy: '" + rp.getStrategy() + "'");
                    }
                }
            }

            // 9. Failure Policy Validation
            if (state.getFailurePolicy() != null) {
                FailurePolicyConfig fp = state.getFailurePolicy();
                if (fp.getBusinessFailure() != null && !fp.getBusinessFailure().isBlank()) {
                    String bf = fp.getBusinessFailure();
                    if (!"FAIL".equalsIgnoreCase(bf) && !stateCodes.contains(bf)) {
                        errors.add("State '" + sc + "' failurePolicy.businessFailure references non-existent state: '" + bf + "'");
                    } else if (bf.equalsIgnoreCase(sc)) {
                        errors.add("State '" + sc + "' failurePolicy.businessFailure cannot route back to itself (recursive loop)");
                    }
                }
                if (fp.getTechnicalFailure() != null && !fp.getTechnicalFailure().isBlank()) {
                    String tf = fp.getTechnicalFailure();
                    if (!"FAIL".equalsIgnoreCase(tf) && !"RETRY".equalsIgnoreCase(tf) && !stateCodes.contains(tf)) {
                        errors.add("State '" + sc + "' failurePolicy.technicalFailure references non-existent state: '" + tf + "'");
                    } else if (tf.equalsIgnoreCase(sc)) {
                        errors.add("State '" + sc + "' failurePolicy.technicalFailure cannot route back to itself (recursive loop)");
                    }
                }
                if (fp.getRetryExhausted() != null && !fp.getRetryExhausted().isBlank()) {
                    String re = fp.getRetryExhausted();
                    if (!"FAIL".equalsIgnoreCase(re) && !stateCodes.contains(re)) {
                        errors.add("State '" + sc + "' failurePolicy.retryExhausted references non-existent state: '" + re + "'");
                    } else if (re.equalsIgnoreCase(sc)) {
                        errors.add("State '" + sc + "' failurePolicy.retryExhausted cannot route back to itself (recursive loop)");
                    }
                }
            }
        }

        // 9. Transitions Reference Integrity
        for (TransitionConfig t : allTransitions) {
            if (t.getFromState() == null || !stateCodes.contains(t.getFromState())) {
                errors.add("Transition references non-existent fromState: '" + t.getFromState() + "'");
            }
            if (t.getToState() == null || !stateCodes.contains(t.getToState())) {
                errors.add("Transition from '" + t.getFromState() + "' references non-existent toState: '" + t.getToState() + "'");
            }
        }

        // 10. Reachability Analysis from Initial State
        if (effectiveInitialState != null && stateCodes.contains(effectiveInitialState)) {
            Set<String> reachable = new HashSet<>();
            Queue<String> queue = new LinkedList<>();
            queue.add(effectiveInitialState);
            reachable.add(effectiveInitialState);

            while (!queue.isEmpty()) {
                String curr = queue.poll();
                List<TransitionConfig> out = outgoingByState.getOrDefault(curr, List.of());
                for (TransitionConfig t : out) {
                    if (t.getToState() != null && reachable.add(t.getToState())) {
                        queue.add(t.getToState());
                    }
                }
            }

            for (String sc : stateCodes) {
                if (!reachable.contains(sc)) {
                    warnings.add("State '" + sc + "' is unreachable from initial state '" + effectiveInitialState + "'");
                }
            }
        }

        // 11. Terminal State and Completion Path
        Set<String> terminalStates = new HashSet<>();
        for (StateConfig s : config.getStates()) {
            if (WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS.equalsIgnoreCase(s.getStateType())
                    || WorkflowConstants.STATE_TYPE_TERMINAL_REJECT.equalsIgnoreCase(s.getStateType())) {
                terminalStates.add(s.getStateCode());
            }
        }

        if (terminalStates.isEmpty()) {
            warnings.add("Workflow has no TERMINAL_SUCCESS or TERMINAL_REJECT state");
        } else if (effectiveInitialState != null && stateCodes.contains(effectiveInitialState)) {
            // Check if there is a path from initial state to at least one terminal state
            boolean reachesTerminal = false;
            Set<String> visited = new HashSet<>();
            Queue<String> q = new LinkedList<>();
            q.add(effectiveInitialState);
            visited.add(effectiveInitialState);

            while (!q.isEmpty()) {
                String curr = q.poll();
                if (terminalStates.contains(curr)) {
                    reachesTerminal = true;
                    break;
                }
                for (TransitionConfig t : outgoingByState.getOrDefault(curr, List.of())) {
                    if (t.getToState() != null && visited.add(t.getToState())) {
                        q.add(t.getToState());
                    }
                }
            }

            if (!reachesTerminal) {
                errors.add("Workflow does not contain a valid path from initial state to any terminal state");
            }
        }

        // 12. Dead-end Non-Terminal States Check
        for (StateConfig s : config.getStates()) {
            String sc = s.getStateCode();
            boolean isTerminal = terminalStates.contains(sc);
            List<TransitionConfig> out = outgoingByState.getOrDefault(sc, List.of());
            if (!isTerminal && out.isEmpty()) {
                errors.add("Non-terminal state '" + sc + "' has no outgoing transitions (dead-end)");
            }
        }

        boolean valid = errors.isEmpty();
        return WorkflowValidationResponse.builder()
                .valid(valid)
                .errors(errors)
                .warnings(warnings)
                .build();
    }
}
