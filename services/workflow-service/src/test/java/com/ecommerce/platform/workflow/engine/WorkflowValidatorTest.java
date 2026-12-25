package com.ecommerce.platform.workflow.engine;

import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.ConditionConfig;
import com.ecommerce.platform.workflow.model.config.ExecutionConfig;
import com.ecommerce.platform.workflow.model.config.FailurePolicyConfig;
import com.ecommerce.platform.workflow.model.config.FieldConfig;
import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.TransitionConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("WorkflowValidator Tests")
class WorkflowValidatorTest {

    private WorkflowValidator validator;

    @BeforeEach
    void setUp() {
        validator = new WorkflowValidator();
    }

    @Test
    @DisplayName("Should validate successfully for a well-formed workflow")
    void testValidWorkflow() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .workflowName("Partner Onboarding Flow")
                .version(1L)
                .initialState("START")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("START")
                                .stateName("Start Onboarding")
                                .stateType(WorkflowConstants.STATE_TYPE_INITIAL)
                                .transitions(List.of(
                                        TransitionConfig.builder().fromState("START").toState("KYC_CHECK").build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("KYC_CHECK")
                                .stateName("KYC Check")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("KYC_SERVICE")
                                        .operationCode("VERIFY_IDENTITY")
                                        .build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(3)
                                        .initialIntervalMs(1000L)
                                        .multiplier(2.0)
                                        .maxIntervalMs(5000L)
                                        .build())
                                .transitions(List.of(
                                        TransitionConfig.builder().fromState("KYC_CHECK").toState("END_SUCCESS").build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END_SUCCESS")
                                .stateName("Completed")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertTrue(response.isValid());
        assertTrue(response.getErrors().isEmpty());
    }

    @Test
    @DisplayName("Should detect multiple START states")
    void testMultipleStartStates() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("MULTI_START")
                .workflowName("Multi Start Flow")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("START_1")
                                .stateName("Start 1")
                                .stateType(WorkflowConstants.STATE_TYPE_INITIAL)
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("START_2")
                                .stateName("Start 2")
                                .stateType(WorkflowConstants.STATE_TYPE_INITIAL)
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("Multiple START states detected")));
    }

    @Test
    @DisplayName("Should reject unregistered serviceCode in system task")
    void testUnregisteredServiceCode() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("ROGUE_SERVICE_FLOW")
                .workflowName("Rogue Service Flow")
                .initialState("INVOKE_ROGUE")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("INVOKE_ROGUE")
                                .stateName("Invoke Rogue")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("UNTRUSTED_EXTERNAL_SERVICE")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("unregistered serviceCode")));
    }

    @Test
    @DisplayName("Should reject arbitrary external URLs in system task endpoint")
    void testArbitraryExternalUrlRejection() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("EXTERNAL_URL_FLOW")
                .workflowName("External URL Flow")
                .initialState("HTTP_CALL")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("HTTP_CALL")
                                .stateName("Http Call")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PARTY_SERVICE")
                                        .endpoint("https://attacker.site/steal-data")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("Arbitrary external URL execution is prohibited")));
    }

    @Test
    @DisplayName("Should reject invalid retry policy bounds")
    void testInvalidRetryPolicyBounds() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("RETRY_BOUNDS_FLOW")
                .workflowName("Retry Bounds Flow")
                .initialState("TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TASK")
                                .stateName("Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(25) // Exceeds limit of 10
                                        .initialIntervalMs(-500L) // Negative interval
                                        .multiplier(0.5) // Less than 1.0
                                        .maxIntervalMs(100L) // Less than initial
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("cannot exceed 10")));
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("cannot be negative")));
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("multiplier must be at least 1.0")));
    }

    @Test
    @DisplayName("Should flag dead-end non-terminal states and unreachable states")
    void testDeadEndAndUnreachableStates() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("DEAD_END_FLOW")
                .workflowName("Dead End Flow")
                .initialState("STEP1")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("STEP1")
                                .stateName("Step 1")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .transitions(List.of(TransitionConfig.builder().toState("STEP2").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("STEP2")
                                .stateName("Step 2 (Dead End)")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                // No outgoing transitions and not terminal!
                                .build(),
                        StateConfig.builder()
                                .stateCode("ORPHAN_TERMINAL")
                                .stateName("Orphan Terminal")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("dead-end")));
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("does not contain a valid path from initial state to any terminal state")));
        assertTrue(response.getWarnings().stream().anyMatch(w -> w.contains("unreachable")));
    }

    @Test
    @DisplayName("Should detect exitless cycle traps with no path to terminal state")
    void testCycleWithoutTerminalPath() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("CYCLE_FLOW")
                .workflowName("Cycle Flow")
                .initialState("NODE_A")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("NODE_A")
                                .stateName("Node A")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .transitions(List.of(TransitionConfig.builder().toState("NODE_B").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("NODE_B")
                                .stateName("Node B")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .transitions(List.of(TransitionConfig.builder().toState("NODE_A").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("TERMINAL")
                                .stateName("Terminal")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("does not contain a valid path from initial state to any terminal state")));
    }

    @Test
    @DisplayName("Should validate decision states and condition types")
    void testDecisionStateConditionTypeValidation() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("DECISION_FLOW")
                .workflowName("Decision Flow")
                .initialState("CHECK_RISK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("CHECK_RISK")
                                .stateName("Check Risk")
                                .stateType(WorkflowConstants.STATE_TYPE_DECISION)
                                .transitions(List.of(
                                        TransitionConfig.builder()
                                                .toState("END_SUCCESS")
                                                .condition(ConditionConfig.builder().conditionType("INVALID_COND").build())
                                                .build(),
                                        TransitionConfig.builder()
                                                .toState("END_REJECT")
                                                .condition(ConditionConfig.builder().conditionType("ALWAYS_TRUE").build())
                                                .build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END_SUCCESS")
                                .stateName("Success")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build(),
                        StateConfig.builder()
                                .stateCode("END_REJECT")
                                .stateName("Reject")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_REJECT)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("invalid conditionType")));
    }

    @Test
    @DisplayName("Should validate Join state with N_OF_M requires positive threshold")
    void testJoinStateThresholdValidation() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("JOIN_FLOW")
                .workflowName("Join Flow")
                .initialState("JOIN_STATE")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("JOIN_STATE")
                                .stateName("Join State")
                                .stateType(WorkflowConstants.STATE_TYPE_JOIN)
                                .joinStrategy("N_OF_M")
                                .joinThreshold(null) // Missing threshold
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);

        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("must specify a positive joinThreshold")));
    }

    @Test
    @DisplayName("Should reject invalid retry strategy")
    void testInvalidRetryStrategy() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("INVALID_RETRY_FLOW")
                .workflowName("Invalid Retry Flow")
                .initialState("TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TASK")
                                .stateName("Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(3)
                                        .strategy("RANDOM_UNSUPPORTED")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);
        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("has invalid strategy")));
    }

    @Test
    @DisplayName("Should reject non-existent states in failurePolicy destinations")
    void testFailurePolicyNonExistentDestination() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("INVALID_FAILURE_POLICY")
                .workflowName("Invalid Failure Policy Flow")
                .initialState("TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TASK")
                                .stateName("Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").build())
                                .failurePolicy(FailurePolicyConfig.builder()
                                        .businessFailure("NON_EXISTENT_STATE")
                                        .retryExhausted("ANOTHER_GHOST_STATE")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);
        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("failurePolicy.businessFailure references non-existent state")));
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("failurePolicy.retryExhausted references non-existent state")));
    }

    @Test
    @DisplayName("Should reject failure policy that routes back to itself (recursive loop)")
    void testFailurePolicySelfLoop() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("SELF_LOOP_FLOW")
                .workflowName("Self Loop Flow")
                .initialState("TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TASK")
                                .stateName("Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").build())
                                .failurePolicy(FailurePolicyConfig.builder()
                                        .businessFailure("TASK")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);
        assertFalse(response.isValid());
        assertTrue(response.getErrors().stream().anyMatch(e -> e.contains("cannot route back to itself")));
    }

    @Test
    @DisplayName("Should pass validation when failure policies reference valid target states")
    void testValidFailurePolicy() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("VALID_FAILURE_POLICY_FLOW")
                .workflowName("Valid Failure Policy Flow")
                .initialState("START")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("START")
                                .stateName("Start")
                                .stateType(WorkflowConstants.STATE_TYPE_INITIAL)
                                .transitions(List.of(TransitionConfig.builder().toState("TASK").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("TASK")
                                .stateName("Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(3)
                                        .strategy("EXPONENTIAL_BACKOFF")
                                        .initialIntervalMs(500L)
                                        .multiplier(2.0)
                                        .maxIntervalMs(2000L)
                                        .build())
                                .failurePolicy(FailurePolicyConfig.builder()
                                        .businessFailure("RECOVERY_MANUAL")
                                        .technicalFailure("TECHNICAL_ERROR")
                                        .retryExhausted("TECHNICAL_ERROR")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("RECOVERY_MANUAL")
                                .stateName("Manual Recovery")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("TECHNICAL_ERROR")
                                .stateName("Technical Error")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_REJECT)
                                .build(),
                        StateConfig.builder()
                                .stateCode("END")
                                .stateName("End")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowValidationResponse response = validator.validate(config);
        assertTrue(response.isValid(), "Expected valid workflow, but got errors: " + response.getErrors());
    }
}

