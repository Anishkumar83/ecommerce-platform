package com.ecommerce.platform.workflow.engine;

import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceData;
import com.ecommerce.platform.workflow.dto.request.ExecuteActionRequest;
import com.ecommerce.platform.workflow.dto.request.ResumeWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.RetryTaskRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.response.TaskExecutionResult;
import com.ecommerce.platform.workflow.engine.executor.WorkflowTaskExecutor;
import com.ecommerce.platform.workflow.engine.executor.WorkflowTaskExecutorResolver;
import com.ecommerce.platform.workflow.exception.InvalidWorkflowTransitionException;
import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.ConditionConfig;
import com.ecommerce.platform.workflow.model.config.ExecutionConfig;
import com.ecommerce.platform.workflow.model.config.FailurePolicyConfig;
import com.ecommerce.platform.workflow.model.config.FieldConfig;
import com.ecommerce.platform.workflow.model.config.RetryPolicyConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.TransitionConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceAuditRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceDataRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("WorkflowEngine Tests")
class WorkflowEngineTest {

    @Mock
    private WorkflowInstanceRepository workflowInstanceRepository;
    @Mock
    private WorkflowInstanceDataRepository workflowInstanceDataRepository;
    @Mock
    private WorkflowInstanceAuditRepository workflowInstanceAuditRepository;
    @Mock
    private WorkflowTaskExecutorResolver taskExecutorResolver;

    private ConditionEvaluator conditionEvaluator;
    private WorkflowEngineImpl engine;

    @BeforeEach
    void setUp() {
        conditionEvaluator = new ConditionEvaluator();
        engine = new WorkflowEngineImpl();
        engine.setWorkflowInstanceRepository(workflowInstanceRepository);
        engine.setWorkflowInstanceDataRepository(workflowInstanceDataRepository);
        engine.setWorkflowInstanceAuditRepository(workflowInstanceAuditRepository);
        engine.setConditionEvaluator(conditionEvaluator);
        engine.setTaskExecutorResolver(taskExecutorResolver);
        engine.setBackoffDelayer(delayMs -> {});
    }

    @Test
    @DisplayName("Should start workflow instance in initial state")
    void testStartWorkflowInstance() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("ONBOARDING")
                .initialState("STEP_ONE")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("STEP_ONE")
                                .stateName("Step One")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(10L)
                .referenceId("WDEF001")
                .workflowCode("ONBOARDING")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("ONBOARDING")
                .businessReferenceId("PTY999")
                .businessType("PARTY")
                .initialData(Map.of("category", "INDIVIDUAL"))
                .actor("system-agent")
                .build();

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(invocation -> {
            WorkflowInstance saved = invocation.getArgument(0);
            saved.setId(100L);
            return saved;
        });

        WorkflowInstance instance = engine.start(def, request);

        assertNotNull(instance);
        assertEquals("STEP_ONE", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_IN_PROGRESS, instance.getStatusCode());
        verify(workflowInstanceRepository, times(1)).save(any(WorkflowInstance.class));
        verify(workflowInstanceDataRepository, times(1)).upsert(any(WorkflowInstanceData.class));
        verify(workflowInstanceAuditRepository, times(1)).save(any());
    }

    @Test
    @DisplayName("Should auto-advance from INITIAL pseudo-state to target state on start")
    void testStartWorkflowInstanceAutoAdvanceFromInitialState() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .initialState("START")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("START")
                                .stateName("Start")
                                .stateType(WorkflowConstants.STATE_TYPE_INITIAL)
                                .transitions(List.of(
                                        TransitionConfig.builder()
                                                .transitionCode("T_START_1")
                                                .fromState("START")
                                                .toState("BASIC_DETAILS")
                                                .actionCode("*")
                                                .build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("BASIC_DETAILS")
                                .stateName("Basic Details")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(11L)
                .referenceId("WDEF-PARTNER-ONBOARDING")
                .workflowCode("PARTNER_ONBOARDING")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-101")
                .businessType("PARTY")
                .actor("admin")
                .build();

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(invocation -> {
            WorkflowInstance saved = invocation.getArgument(0);
            saved.setId(200L);
            return saved;
        });

        WorkflowInstance instance = engine.start(def, request);

        assertNotNull(instance);
        assertEquals("BASIC_DETAILS", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_IN_PROGRESS, instance.getStatusCode());
        verify(workflowInstanceRepository, times(1)).update(any(WorkflowInstance.class));
    }

    @Test
    @DisplayName("Should evaluate condition and transition to correct target state")
    void testExecuteActionWithBranchingCondition() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("APPROVAL_FLOW")
                .initialState("REVIEW")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("REVIEW")
                                .stateName("Review Application")
                                .stateType(WorkflowConstants.STATE_TYPE_HUMAN_REVIEW)
                                .fields(List.of(
                                        FieldConfig.builder().fieldCode("creditScore").fieldName("Credit Score").required(true).build()
                                ))
                                .actions(List.of(
                                        ActionConfig.builder().actionCode("EVALUATE").actionName("Evaluate").build()
                                ))
                                .transitions(List.of(
                                        // Priority 1: High credit score -> APPROVED
                                        TransitionConfig.builder()
                                                .fromState("REVIEW")
                                                .toState("AUTO_APPROVED")
                                                .actionCode("EVALUATE")
                                                .priority(1)
                                                .condition(ConditionConfig.builder()
                                                        .conditionType("EXPRESSION")
                                                        .expression("#data['creditScore'] >= 750")
                                                        .build())
                                                .build(),
                                        // Priority 2: Fallback -> MANUAL_AUDIT
                                        TransitionConfig.builder()
                                                .fromState("REVIEW")
                                                .toState("MANUAL_AUDIT")
                                                .actionCode("EVALUATE")
                                                .priority(2)
                                                .condition(ConditionConfig.builder().conditionType("ALWAYS_TRUE").build())
                                                .build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("AUTO_APPROVED")
                                .stateName("Auto Approved")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build(),
                        StateConfig.builder()
                                .stateCode("MANUAL_AUDIT")
                                .stateName("Manual Audit")
                                .stateType(WorkflowConstants.STATE_TYPE_HUMAN_REVIEW)
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(20L)
                .referenceId("WDEF002")
                .workflowCode("APPROVAL_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowInstance instance = WorkflowInstance.builder()
                .id(200L)
                .referenceId("WINST002")
                .workflowDefinitionId(20L)
                .workflowCode("APPROVAL_FLOW")
                .currentState("REVIEW")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .version(0L)
                .build();

        // Test with credit score 800 -> Expect AUTO_APPROVED (Terminal Success -> COMPLETED)
        ExecuteActionRequest req = ExecuteActionRequest.builder()
                .instanceReferenceId("WINST002")
                .actionCode("EVALUATE")
                .data(Map.of("creditScore", 800))
                .actor("officer1")
                .build();

        when(workflowInstanceDataRepository.findAllByInstanceId(200L)).thenReturn(List.of(
                WorkflowInstanceData.builder().stateCode("REVIEW").dataJson("{\"creditScore\":800}").build()
        ));
        when(workflowInstanceRepository.update(any(WorkflowInstance.class))).thenReturn(1);

        WorkflowInstance result = engine.executeAction(instance, def, req);

        assertEquals("AUTO_APPROVED", result.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_COMPLETED, result.getStatusCode());
        assertNotNull(result.getCompletedAt());
        verify(workflowInstanceRepository, times(1)).update(any(WorkflowInstance.class));
    }

    @Test
    @DisplayName("Should resume PAUSED workflow instance and transition to IN_PROGRESS")
    void testResumeWorkflowInstance_WhenPaused_TransitionsToInProgress() {
        WorkflowInstance instance = WorkflowInstance.builder()
                .id(300L)
                .referenceId("WINST300")
                .workflowDefinitionId(10L)
                .workflowCode("ONBOARDING")
                .currentState("STEP_ONE")
                .statusCode(WorkflowConstants.INST_STATUS_PAUSED)
                .version(0L)
                .build();

        ResumeWorkflowInstanceRequest req = ResumeWorkflowInstanceRequest.builder()
                .instanceReferenceId("WINST300")
                .data(Map.of("phone", "+1234567890"))
                .actor("officer1")
                .build();

        when(workflowInstanceRepository.update(any(WorkflowInstance.class))).thenReturn(1);
        when(workflowInstanceDataRepository.findByInstanceIdAndStateCode(300L, "STEP_ONE")).thenReturn(Optional.empty());

        WorkflowInstance result = engine.resume(instance, req);

        assertEquals(WorkflowConstants.INST_STATUS_IN_PROGRESS, result.getStatusCode());
        assertNotNull(result.getLastActivityAt());
        assertEquals("officer1", result.getUpdatedBy());
        verify(workflowInstanceRepository, times(1)).update(instance);
        verify(workflowInstanceAuditRepository, times(1)).save(any());
        verify(workflowInstanceDataRepository, times(1)).upsert(any());
    }

    @Test
    @DisplayName("Should throw exception when attempting to resume a terminal workflow instance")
    void testResumeWorkflowInstance_WhenTerminal_ThrowsException() {
        WorkflowInstance instance = WorkflowInstance.builder()
                .id(301L)
                .referenceId("WINST301")
                .currentState("COMPLETED_STATE")
                .statusCode(WorkflowConstants.INST_STATUS_COMPLETED)
                .build();

        ResumeWorkflowInstanceRequest req = ResumeWorkflowInstanceRequest.builder()
                .instanceReferenceId("WINST301")
                .build();

        assertThrows(InvalidWorkflowTransitionException.class, () -> engine.resume(instance, req));
    }

    @Test
    @DisplayName("System task succeeds on first attempt: saves response data and auto-advances to next state")
    void testSystemTask_SuccessOnFirstAttempt() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("SYS_FLOW")
                .initialState("CALL_SERVICE")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("CALL_SERVICE")
                                .stateName("Call Service")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PARTY_SERVICE")
                                        .handlerType("REST")
                                        .endpoint("/api/v1/parties/verify")
                                        .build())
                                .transitions(List.of(
                                        TransitionConfig.builder().toState("END_SUCCESS").build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END_SUCCESS")
                                .stateName("Success")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(1L)
                .referenceId("WDEF001")
                .workflowCode("SYS_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        StartWorkflowInstanceRequest req = StartWorkflowInstanceRequest.builder()
                .workflowCode("SYS_FLOW")
                .businessReferenceId("PTY-100")
                .businessType("PARTY")
                .actor("system")
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.success(Map.of("verified", true), 120L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(500L);
            return inst;
        });

        WorkflowInstance instance = engine.start(def, req);

        assertNotNull(instance);
        assertEquals("END_SUCCESS", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_COMPLETED, instance.getStatusCode());
        verify(mockExecutor, times(1)).execute(any(), any(), any(), any());
        verify(workflowInstanceDataRepository, atLeastOnce()).upsert(any());
        verify(workflowInstanceAuditRepository, atLeast(2)).save(any());
    }

    @Test
    @DisplayName("System task succeeds on retry attempt after transient failure")
    void testSystemTask_RetrySuccessOnSecondAttempt() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("RETRY_FLOW")
                .initialState("TRANSIENT_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TRANSIENT_TASK")
                                .stateName("Transient Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PARTY_SERVICE")
                                        .handlerType("REST")
                                        .build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(3)
                                        .initialIntervalMs(500L)
                                        .strategy("EXPONENTIAL_BACKOFF")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END_SUCCESS").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("END_SUCCESS")
                                .stateName("Success")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(2L)
                .referenceId("WDEF002")
                .workflowCode("RETRY_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        StartWorkflowInstanceRequest req = StartWorkflowInstanceRequest.builder()
                .workflowCode("RETRY_FLOW")
                .businessReferenceId("PTY-101")
                .actor("system")
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));

        when(mockExecutor.execute(any(), any(), any(), any()))
                .thenReturn(TaskExecutionResult.failure("HTTP_503", "Service Unavailable", true, 80L))
                .thenReturn(TaskExecutionResult.success(Map.of("status", "OK"), 90L));

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(501L);
            return inst;
        });

        List<Long> delays = new ArrayList<>();
        engine.setBackoffDelayer(delays::add);

        WorkflowInstance instance = engine.start(def, req);

        assertEquals("END_SUCCESS", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_COMPLETED, instance.getStatusCode());
        verify(mockExecutor, times(2)).execute(any(), any(), any(), any());
        assertEquals(1, delays.size(), "Should have delayed once between attempt 1 and 2");
        assertEquals(500L, delays.get(0));
    }

    @Test
    @DisplayName("System task exhausts retries and routes to retryExhausted destination state")
    void testSystemTask_RetryExhaustion_RoutesToConfiguredState() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("EXHAUST_FLOW")
                .initialState("FAILING_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("FAILING_TASK")
                                .stateName("Failing Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PAYMENT_SERVICE")
                                        .handlerType("REST")
                                        .build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(3)
                                        .initialIntervalMs(200L)
                                        .strategy("FIXED")
                                        .build())
                                .failurePolicy(FailurePolicyConfig.builder()
                                        .retryExhausted("FALLBACK_MANUAL")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END_SUCCESS").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("FALLBACK_MANUAL")
                                .stateName("Manual Fallback")
                                .stateType(WorkflowConstants.STATE_TYPE_HUMAN_REVIEW)
                                .build(),
                        StateConfig.builder()
                                .stateCode("END_SUCCESS")
                                .stateName("Success")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(3L)
                .referenceId("WDEF003")
                .workflowCode("EXHAUST_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        StartWorkflowInstanceRequest req = StartWorkflowInstanceRequest.builder()
                .workflowCode("EXHAUST_FLOW")
                .businessReferenceId("PTY-102")
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.failure("HTTP_504", "Gateway Timeout", true, 100L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(502L);
            return inst;
        });

        List<Long> delays = new ArrayList<>();
        engine.setBackoffDelayer(delays::add);

        WorkflowInstance instance = engine.start(def, req);

        assertEquals("FALLBACK_MANUAL", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_IN_PROGRESS, instance.getStatusCode());
        verify(mockExecutor, times(3)).execute(any(), any(), any(), any());
        assertEquals(2, delays.size(), "Should have delayed 2 times across 3 attempts");
    }

    @Test
    @DisplayName("System task business failure aborts retries immediately and routes to businessFailure state")
    void testSystemTask_BusinessFailure_AbortsRetry_RoutesToBusinessFailure() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("BIZ_FAIL_FLOW")
                .initialState("KYC_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("KYC_TASK")
                                .stateName("KYC Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("KYC_SERVICE")
                                        .handlerType("REST")
                                        .build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(5)
                                        .initialIntervalMs(1000L)
                                        .build())
                                .failurePolicy(FailurePolicyConfig.builder()
                                        .businessFailure("DOCUMENT_CORRECTION")
                                        .technicalFailure("TECHNICAL_ERROR")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END_SUCCESS").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("DOCUMENT_CORRECTION")
                                .stateName("Document Correction")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .build(),
                        StateConfig.builder()
                                .stateCode("TECHNICAL_ERROR")
                                .stateName("Technical Error")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_REJECT)
                                .build(),
                        StateConfig.builder()
                                .stateCode("END_SUCCESS")
                                .stateName("Success")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(4L)
                .referenceId("WDEF004")
                .workflowCode("BIZ_FAIL_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        StartWorkflowInstanceRequest req = StartWorkflowInstanceRequest.builder()
                .workflowCode("BIZ_FAIL_FLOW")
                .businessReferenceId("PTY-103")
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.failure("HTTP_422", "KYC_REJECTED: PAN card number does not match registered name", false, 50L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(503L);
            return inst;
        });

        WorkflowInstance instance = engine.start(def, req);

        assertEquals("DOCUMENT_CORRECTION", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_IN_PROGRESS, instance.getStatusCode());
        verify(mockExecutor, times(1)).execute(any(), any(), any(), any());
    }

    @Test
    @DisplayName("System task validation failure (HTTP 400) fails fast and routes to businessFailure")
    void testSystemTask_ValidationFailure_RoutesToBusinessFailure() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("VAL_FAIL_FLOW")
                .initialState("VALIDATE_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("VALIDATE_TASK")
                                .stateName("Validate Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PARTY_SERVICE")
                                        .handlerType("REST")
                                        .build())
                                .retryPolicy(RetryPolicyConfig.builder().enabled(true).maxAttempts(3).build())
                                .failurePolicy(FailurePolicyConfig.builder().businessFailure("CORRECTION").build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("CORRECTION")
                                .stateName("Correction")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .build(),
                        StateConfig.builder().stateCode("END").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(5L)
                .referenceId("WDEF005")
                .workflowCode("VAL_FAIL_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.failure("HTTP_400", "Invalid postal code", false, 30L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(504L);
            return inst;
        });

        WorkflowInstance instance = engine.start(def, StartWorkflowInstanceRequest.builder().workflowCode("VAL_FAIL_FLOW").businessReferenceId("PTY-104").build());

        assertEquals("CORRECTION", instance.getCurrentState());
        verify(mockExecutor, times(1)).execute(any(), any(), any(), any());
    }

    @Test
    @DisplayName("System task auth failure (HTTP 401) fails fast and routes to technicalFailure")
    void testSystemTask_AuthFailure_RoutesToTechnicalFailure() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("AUTH_FAIL_FLOW")
                .initialState("AUTH_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("AUTH_TASK")
                                .stateName("Auth Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PAYMENT_SERVICE")
                                        .handlerType("REST")
                                        .build())
                                .retryPolicy(RetryPolicyConfig.builder().enabled(true).maxAttempts(3).build())
                                .failurePolicy(FailurePolicyConfig.builder().technicalFailure("TECH_FAIL").build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("TECH_FAIL")
                                .stateName("Tech Fail")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_REJECT)
                                .build(),
                        StateConfig.builder().stateCode("END").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(6L)
                .referenceId("WDEF006")
                .workflowCode("AUTH_FAIL_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.failure("HTTP_401", "Unauthorized API Key", false, 40L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(505L);
            return inst;
        });

        WorkflowInstance instance = engine.start(def, StartWorkflowInstanceRequest.builder().workflowCode("AUTH_FAIL_FLOW").businessReferenceId("PTY-105").build());

        assertEquals("TECH_FAIL", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_FAILED, instance.getStatusCode());
        verify(mockExecutor, times(1)).execute(any(), any(), any(), any());
    }

    @Test
    @DisplayName("System task with nonRetryableErrorCodes fails fast without retries even on HTTP 500")
    void testSystemTask_NonRetryableErrorCodes_FailsFast() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("NON_RETRY_CODE_FLOW")
                .initialState("PAYMENT_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("PAYMENT_TASK")
                                .stateName("Payment Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PAYMENT_SERVICE")
                                        .handlerType("REST")
                                        .build())
                                .retryPolicy(RetryPolicyConfig.builder()
                                        .enabled(true)
                                        .maxAttempts(5)
                                        .nonRetryableErrorCodes(List.of("HTTP_500"))
                                        .build())
                                .failurePolicy(FailurePolicyConfig.builder().technicalFailure("TECH_ERROR").build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("TECH_ERROR")
                                .stateName("Tech Error")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_REJECT)
                                .build(),
                        StateConfig.builder().stateCode("END").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(7L)
                .referenceId("WDEF007")
                .workflowCode("NON_RETRY_CODE_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.failure("HTTP_500", "Critical gateway issue", true, 60L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(506L);
            return inst;
        });

        WorkflowInstance instance = engine.start(def, StartWorkflowInstanceRequest.builder().workflowCode("NON_RETRY_CODE_FLOW").businessReferenceId("PTY-106").build());

        assertEquals("TECH_ERROR", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_FAILED, instance.getStatusCode());
        verify(mockExecutor, times(1)).execute(any(), any(), any(), any());
    }

    @Test
    @DisplayName("System task failure with no failure destination marks instance FAILED")
    void testSystemTask_NoDestinationConfigured_MarksInstanceFailed() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("NO_DEST_FLOW")
                .initialState("LONE_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("LONE_TASK")
                                .stateName("Lone Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder()
                                        .serviceCode("PARTY_SERVICE")
                                        .handlerType("REST")
                                        .build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder().stateCode("END").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(8L)
                .referenceId("WDEF008")
                .workflowCode("NO_DEST_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.failure("CONNECT_ERROR", "Connection refused", true, 100L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(507L);
            return inst;
        });

        WorkflowInstance instance = engine.start(def, StartWorkflowInstanceRequest.builder().workflowCode("NO_DEST_FLOW").businessReferenceId("PTY-107").build());

        assertEquals("LONE_TASK", instance.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_FAILED, instance.getStatusCode());
        assertNotNull(instance.getCompletedAt());
    }

    @Test
    @DisplayName("System task passes stable idempotencyKey to executor across retries")
    void testSystemTask_IdempotencyKeyPassedToExecutor() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("IDEMP_FLOW")
                .initialState("TASK_A")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TASK_A")
                                .stateName("Task A")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").handlerType("REST").build())
                                .retryPolicy(RetryPolicyConfig.builder().enabled(true).maxAttempts(2).initialIntervalMs(100L).build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder().stateCode("END").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(9L)
                .referenceId("WDEF009")
                .workflowCode("IDEMP_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));

        ArgumentCaptor<String> idempKeyCaptor = ArgumentCaptor.forClass(String.class);
        when(mockExecutor.execute(any(), any(), any(), idempKeyCaptor.capture()))
                .thenReturn(TaskExecutionResult.failure("HTTP_502", "Bad Gateway", true, 50L))
                .thenReturn(TaskExecutionResult.success(Map.of("done", true), 50L));

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(508L);
            return inst;
        });

        engine.start(def, StartWorkflowInstanceRequest.builder().workflowCode("IDEMP_FLOW").businessReferenceId("PTY-108").build());

        List<String> capturedKeys = idempKeyCaptor.getAllValues();
        assertEquals(2, capturedKeys.size());
        assertEquals(capturedKeys.get(0), capturedKeys.get(1), "Idempotency key must be identical across retry attempts");
        assertTrue(capturedKeys.get(0).startsWith("IDEMP-"));
        assertTrue(capturedKeys.get(0).contains("-TASK_A"));
    }

    @Test
    @DisplayName("Cycle detection terminates infinite loop between system tasks")
    void testSystemTask_CycleDetection() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("CYCLE_FLOW")
                .initialState("TASK_1")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TASK_1")
                                .stateName("Task 1")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").handlerType("REST").build())
                                .transitions(List.of(TransitionConfig.builder().toState("TASK_2").build()))
                                .build(),
                        StateConfig.builder()
                                .stateCode("TASK_2")
                                .stateName("Task 2")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").handlerType("REST").build())
                                .transitions(List.of(TransitionConfig.builder().toState("TASK_1").build())) // loops back!
                                .build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(10L)
                .referenceId("WDEF010")
                .workflowCode("CYCLE_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(TaskExecutionResult.success(Map.of(), 10L));

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(509L);
            return inst;
        });

        WorkflowInstance instance = engine.start(def, StartWorkflowInstanceRequest.builder().workflowCode("CYCLE_FLOW").businessReferenceId("PTY-109").build());

        assertEquals(WorkflowConstants.INST_STATUS_FAILED, instance.getStatusCode());
        assertNotNull(instance.getCompletedAt());
    }

    @Test
    @DisplayName("retryTask re-executes system task and transitions to success")
    void testRetryTask_RestartsFailedSystemTask() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("MANUAL_RETRY_FLOW")
                .initialState("SYS_TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("SYS_TASK")
                                .stateName("System Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").handlerType("REST").build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder().stateCode("END").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(11L)
                .referenceId("WDEF011")
                .workflowCode("MANUAL_RETRY_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowInstance instance = WorkflowInstance.builder()
                .id(510L)
                .referenceId("WINST510")
                .workflowDefinitionId(11L)
                .workflowCode("MANUAL_RETRY_FLOW")
                .currentState("SYS_TASK")
                .statusCode(WorkflowConstants.INST_STATUS_FAILED)
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.success(Map.of("recovered", true), 50L)
        );

        WorkflowInstance result = engine.retryTask(instance, def, RetryTaskRequest.builder().instanceReferenceId("WINST510").build());

        assertEquals("END", result.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_COMPLETED, result.getStatusCode());
        verify(mockExecutor, times(1)).execute(any(), any(), any(), any());
    }

    @Test
    @DisplayName("System task handles thread interruption during backoff delay gracefully")
    void testSystemTask_InterruptHandling() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("INTERRUPT_FLOW")
                .initialState("TASK")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("TASK")
                                .stateName("Task")
                                .stateType(WorkflowConstants.STATE_TYPE_SYSTEM_TASK)
                                .execution(ExecutionConfig.builder().serviceCode("PARTY_SERVICE").handlerType("REST").build())
                                .retryPolicy(RetryPolicyConfig.builder().enabled(true).maxAttempts(3).initialIntervalMs(500L).build())
                                .transitions(List.of(TransitionConfig.builder().toState("END").build()))
                                .build(),
                        StateConfig.builder().stateCode("END").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(12L)
                .referenceId("WDEF012")
                .workflowCode("INTERRUPT_FLOW")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowTaskExecutor mockExecutor = mock(WorkflowTaskExecutor.class);
        when(taskExecutorResolver.resolve("REST")).thenReturn(Optional.of(mockExecutor));
        when(mockExecutor.execute(any(), any(), any(), any())).thenReturn(
                TaskExecutionResult.failure("HTTP_500", "Server error", true, 20L)
        );

        when(workflowInstanceRepository.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance inst = inv.getArgument(0);
            inst.setId(511L);
            return inst;
        });

        // Simulate interruption during delay
        engine.setBackoffDelayer(delayMs -> {
            throw new InterruptedException("Thread interrupted");
        });

        WorkflowInstance instance = engine.start(def, StartWorkflowInstanceRequest.builder().workflowCode("INTERRUPT_FLOW").businessReferenceId("PTY-111").build());

        assertEquals(WorkflowConstants.INST_STATUS_FAILED, instance.getStatusCode());
    }
}

