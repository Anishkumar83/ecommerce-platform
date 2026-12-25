package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.dto.request.SimulateWorkflowRequest;
import com.ecommerce.platform.workflow.dto.response.WorkflowSimulationResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.engine.ConditionEvaluator;
import com.ecommerce.platform.workflow.engine.WorkflowValidator;
import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.ConditionConfig;
import com.ecommerce.platform.workflow.model.config.ExecutionConfig;
import com.ecommerce.platform.workflow.model.config.FieldConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.TransitionConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowDefinitionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("WorkflowSimulatorService Tests")
class WorkflowSimulatorServiceTest {

    @Mock
    private WorkflowDefinitionRepository workflowDefinitionRepository;

    private WorkflowSimulatorServiceImpl simulatorService;

    @BeforeEach
    void setUp() {
        simulatorService = new WorkflowSimulatorServiceImpl();
        simulatorService.setWorkflowDefinitionRepository(workflowDefinitionRepository);
        simulatorService.setConditionEvaluator(new ConditionEvaluator());
        simulatorService.setWorkflowValidator(new WorkflowValidator());
    }

    @Test
    @DisplayName("Should simulate end-to-end multi-step approval workflow with branching")
    void testEndToEndSimulation() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("MERCHANT_ONBOARDING")
                .workflowName("Merchant Onboarding")
                .initialState("COMPANY_INFO")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("COMPANY_INFO")
                                .stateName("Company Information")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .fields(List.of(
                                        FieldConfig.builder().fieldCode("revenue").fieldName("Annual Revenue").fieldType("NUMBER").build()
                                ))
                                .actions(List.of(
                                        ActionConfig.builder().actionCode("SUBMIT_INFO").actionName("Submit Info").build()
                                ))
                                .transitions(List.of(
                                        TransitionConfig.builder()
                                                .fromState("COMPANY_INFO")
                                                .toState("AUTO_VERIFICATION")
                                                .actionCode("SUBMIT_INFO")
                                                .build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("AUTO_VERIFICATION")
                                .stateName("Automated Verification")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PARTY_SERVICE")
                                        .endpoint("/api/v1/parties/verify")
                                        .handlerType("REST")
                                        .build())
                                .transitions(List.of(
                                        // If revenue >= 1000000 -> FAST_TRACK
                                        TransitionConfig.builder()
                                                .fromState("AUTO_VERIFICATION")
                                                .toState("FAST_TRACK")
                                                .actionCode("*")
                                                .priority(1)
                                                .condition(ConditionConfig.builder()
                                                        .conditionType("EXPRESSION")
                                                        .expression("#data['revenue'] >= 1000000")
                                                        .build())
                                                .build(),
                                        // Fallback -> STANDARD_REVIEW
                                        TransitionConfig.builder()
                                                .fromState("AUTO_VERIFICATION")
                                                .toState("STANDARD_REVIEW")
                                                .actionCode("*")
                                                .priority(2)
                                                .condition(ConditionConfig.builder().conditionType("ALWAYS_TRUE").build())
                                                .build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("FAST_TRACK")
                                .stateName("Fast Track Approved")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build(),
                        StateConfig.builder()
                                .stateCode("STANDARD_REVIEW")
                                .stateName("Standard Manual Review")
                                .stateType(WorkflowConstants.STATE_TYPE_HUMAN_REVIEW)
                                .actions(List.of(
                                        ActionConfig.builder().actionCode("APPROVE").build(),
                                        ActionConfig.builder().actionCode("REJECT").build()
                                ))
                                .transitions(List.of(
                                        TransitionConfig.builder().fromState("STANDARD_REVIEW").toState("FAST_TRACK").actionCode("APPROVE").build(),
                                        TransitionConfig.builder().fromState("STANDARD_REVIEW").toState("REJECTED").actionCode("REJECT").build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("REJECTED")
                                .stateName("Rejected")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_REJECT)
                                .build()
                ))
                .build();

        // Scenario 1: High revenue (1,500,000) -> COMPANY_INFO -> (action SUBMIT_INFO) -> AUTO_VERIFICATION -> auto branch to FAST_TRACK
        SimulateWorkflowRequest req1 = SimulateWorkflowRequest.builder()
                .configuration(config)
                .initialData(Map.of("merchantName", "Acme Enterprise"))
                .actionSequence(List.of(
                        SimulateWorkflowRequest.SimulationActionStep.builder()
                                .actionCode("SUBMIT_INFO")
                                .stepData(Map.of("revenue", 1500000))
                                .build()
                ))
                .autoRunSystemTasks(true)
                .build();

        WorkflowSimulationResponse resp1 = simulatorService.simulate(req1);

        assertTrue(resp1.isCompleted());
        assertEquals("FAST_TRACK", resp1.getFinalState());
        assertEquals("COMPLETED", resp1.getFinalStatus());
        assertEquals(List.of("COMPANY_INFO", "AUTO_VERIFICATION", "FAST_TRACK"), resp1.getPath());
        assertEquals(2, resp1.getSteps().size());
        assertTrue(resp1.getErrors().isEmpty());

        // Scenario 2: Lower revenue (50,000) -> auto branches to STANDARD_REVIEW, then human action APPROVE -> FAST_TRACK
        SimulateWorkflowRequest req2 = SimulateWorkflowRequest.builder()
                .configuration(config)
                .actionSequence(List.of(
                        SimulateWorkflowRequest.SimulationActionStep.builder()
                                .actionCode("SUBMIT_INFO")
                                .stepData(Map.of("revenue", 50000))
                                .build(),
                        SimulateWorkflowRequest.SimulationActionStep.builder()
                                .actionCode("APPROVE")
                                .stepData(Map.of("complianceNotes", "All clear"))
                                .build()
                ))
                .autoRunSystemTasks(true)
                .build();

        WorkflowSimulationResponse resp2 = simulatorService.simulate(req2);

        assertTrue(resp2.isCompleted());
        assertEquals("FAST_TRACK", resp2.getFinalState());
        assertEquals("COMPLETED", resp2.getFinalStatus());
        assertEquals(List.of("COMPANY_INFO", "AUTO_VERIFICATION", "STANDARD_REVIEW", "FAST_TRACK"), resp2.getPath());
    }
}
