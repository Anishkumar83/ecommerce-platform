package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.dto.request.FindActiveWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ResumeWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceResponse;
import com.ecommerce.platform.workflow.engine.ConditionEvaluator;
import com.ecommerce.platform.workflow.engine.WorkflowEngine;
import com.ecommerce.platform.workflow.exception.InvalidWorkflowTransitionException;
import com.ecommerce.platform.workflow.exception.WorkflowInstanceNotFoundException;
import com.ecommerce.platform.workflow.exception.WorkflowValidationException;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowDefinitionRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceAuditRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceDataRepository;
import com.ecommerce.platform.workflow.repository.WorkflowInstanceRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("WorkflowInstanceService Tests - Idempotency & Resume Capability")
class WorkflowInstanceServiceTest {

    @Mock
    private WorkflowInstanceRepository workflowInstanceRepository;
    @Mock
    private WorkflowDefinitionRepository workflowDefinitionRepository;
    @Mock
    private WorkflowInstanceDataRepository workflowInstanceDataRepository;
    @Mock
    private WorkflowInstanceAuditRepository workflowInstanceAuditRepository;
    @Mock
    private WorkflowEngine workflowEngine;
    @Mock
    private ConditionEvaluator conditionEvaluator;

    private WorkflowInstanceServiceImpl service;
    private WorkflowDefinition sampleDefinition;

    @BeforeEach
    void setUp() {
        service = new WorkflowInstanceServiceImpl();
        service.setWorkflowInstanceRepository(workflowInstanceRepository);
        service.setWorkflowDefinitionRepository(workflowDefinitionRepository);
        service.setWorkflowInstanceDataRepository(workflowInstanceDataRepository);
        service.setWorkflowInstanceAuditRepository(workflowInstanceAuditRepository);
        service.setWorkflowEngine(workflowEngine);
        service.setConditionEvaluator(conditionEvaluator);

        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .initialState("COMPANY_INFO")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("COMPANY_INFO")
                                .stateName("Company Information")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .build(),
                        StateConfig.builder()
                                .stateCode("BANK_DETAILS")
                                .stateName("Banking Details")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .build()
                ))
                .build();

        sampleDefinition = WorkflowDefinition.builder()
                .id(1L)
                .referenceId("WDEF001")
                .workflowCode("PARTNER_ONBOARDING")
                .version(1L)
                .configurationJson(JsonConverter.toJson(config))
                .statusCode(WorkflowConstants.DEF_STATUS_PUBLISHED)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();
    }

    @Test
    @DisplayName("1. Starting fresh workflow when no active instance exists should create new instance with created=true")
    void testStartInstance_NewEntity_CreatesNewInstance() {
        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .actor("user-1")
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty());
        when(workflowInstanceRepository.findByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty());
        when(workflowDefinitionRepository.findLatestActiveByWorkflowCode("PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(sampleDefinition));

        WorkflowInstance createdInstance = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .startedAt(Instant.now())
                .lastActivityAt(Instant.now())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .version(0L)
                .build();

        when(workflowEngine.start(sampleDefinition, request)).thenReturn(createdInstance);
        when(workflowInstanceAuditRepository.findRecentByInstanceId(100L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(100L)).thenReturn(Collections.emptyMap());

        WorkflowInstanceResponse response = service.startInstance(request);

        assertNotNull(response);
        assertEquals("WINST100", response.getReferenceId());
        assertEquals("COMPANY_INFO", response.getCurrentState());
        assertEquals(WorkflowConstants.INST_STATUS_IN_PROGRESS, response.getStatusCode());
        assertTrue(response.getCreated(), "Should indicate instance was created");
        assertFalse(response.getResumed(), "Should not be marked as resumed");
        verify(workflowEngine, times(1)).start(sampleDefinition, request);
    }

    @Test
    @DisplayName("2. Starting workflow when active instance already exists should return existing instance idempotently (created=false)")
    void testStartInstance_ActiveEntityExists_ReturnsExistingIdempotently() {
        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .actor("user-1")
                .build();

        WorkflowInstance existingActive = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("BANK_DETAILS")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .startedAt(Instant.now().minusSeconds(3600))
                .lastActivityAt(Instant.now().minusSeconds(100))
                .createdAt(Instant.now().minusSeconds(3600))
                .updatedAt(Instant.now().minusSeconds(100))
                .version(1L)
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(existingActive));
        when(workflowDefinitionRepository.findById(1L)).thenReturn(Optional.of(sampleDefinition));
        when(workflowInstanceAuditRepository.findRecentByInstanceId(100L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(100L)).thenReturn(Map.of("companyName", "Acme Corp"));

        WorkflowInstanceResponse response = service.startInstance(request);

        assertNotNull(response);
        assertEquals("WINST100", response.getReferenceId());
        assertEquals("BANK_DETAILS", response.getCurrentState());
        assertFalse(response.getCreated(), "Should indicate instance was NOT newly created (idempotent reuse)");
        assertFalse(response.getResumed(), "Should not be marked as resumed");
        assertEquals("Acme Corp", response.getAccumulatedData().get("companyName"));

        // Verify workflowEngine.start was NEVER called
        verify(workflowEngine, never()).start(any(), any());
    }

    @Test
    @DisplayName("3. Starting workflow when active instance is PAUSED should return existing instance idempotently")
    void testStartInstance_ActiveEntityPaused_ReturnsExistingIdempotently() {
        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .actor("user-1")
                .build();

        WorkflowInstance existingPaused = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_PAUSED)
                .activeCode(WorkflowConstants.ACTIVE)
                .startedAt(Instant.now().minusSeconds(7200))
                .lastActivityAt(Instant.now().minusSeconds(500))
                .createdAt(Instant.now().minusSeconds(7200))
                .updatedAt(Instant.now().minusSeconds(500))
                .version(1L)
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(existingPaused));
        when(workflowDefinitionRepository.findById(1L)).thenReturn(Optional.of(sampleDefinition));
        when(workflowInstanceAuditRepository.findRecentByInstanceId(100L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(100L)).thenReturn(Collections.emptyMap());

        WorkflowInstanceResponse response = service.startInstance(request);

        assertNotNull(response);
        assertEquals("WINST100", response.getReferenceId());
        assertEquals(WorkflowConstants.INST_STATUS_PAUSED, response.getStatusCode());
        assertFalse(response.getCreated());
        verify(workflowEngine, never()).start(any(), any());
    }

    @Test
    @DisplayName("4. Starting workflow when entity already completed should throw WorkflowValidationException (restart policy)")
    void testStartInstance_EntityCompleted_WithoutForceRestart_ThrowsWorkflowValidationException() {
        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .forceRestart(false)
                .build();

        WorkflowInstance completedInstance = WorkflowInstance.builder()
                .id(90L)
                .referenceId("WINST090")
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .statusCode(WorkflowConstants.INST_STATUS_COMPLETED)
                .activeCode(WorkflowConstants.INACTIVE)
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty());
        when(workflowInstanceRepository.findByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(completedInstance));

        WorkflowValidationException ex = assertThrows(WorkflowValidationException.class, () -> service.startInstance(request));
        assertTrue(ex.getMessage().contains("already completed"));
        verify(workflowEngine, never()).start(any(), any());
    }

    @Test
    @DisplayName("5. Starting workflow when entity completed but forceRestart=true should create new instance")
    void testStartInstance_EntityCompleted_WithForceRestart_CreatesNewInstance() {
        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .forceRestart(true)
                .build();

        WorkflowInstance completedInstance = WorkflowInstance.builder()
                .id(90L)
                .referenceId("WINST090")
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .statusCode(WorkflowConstants.INST_STATUS_COMPLETED)
                .activeCode(WorkflowConstants.INACTIVE)
                .build();

        WorkflowInstance newAttempt = WorkflowInstance.builder()
                .id(101L)
                .referenceId("WINST101")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty());
        when(workflowInstanceRepository.findByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(completedInstance));
        when(workflowDefinitionRepository.findLatestActiveByWorkflowCode("PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(sampleDefinition));
        when(workflowEngine.start(sampleDefinition, request)).thenReturn(newAttempt);
        when(workflowInstanceAuditRepository.findRecentByInstanceId(101L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(101L)).thenReturn(Collections.emptyMap());

        WorkflowInstanceResponse response = service.startInstance(request);

        assertNotNull(response);
        assertEquals("WINST101", response.getReferenceId());
        assertTrue(response.getCreated());
        verify(workflowEngine, times(1)).start(sampleDefinition, request);
    }

    @Test
    @DisplayName("6. Starting workflow when previous attempt was CANCELLED should allow fresh start")
    void testStartInstance_EntityCancelled_AllowsFreshStart() {
        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .build();

        WorkflowInstance cancelledInstance = WorkflowInstance.builder()
                .id(80L)
                .referenceId("WINST080")
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .statusCode(WorkflowConstants.INST_STATUS_CANCELLED)
                .activeCode(WorkflowConstants.INACTIVE)
                .build();

        WorkflowInstance newAttempt = WorkflowInstance.builder()
                .id(102L)
                .referenceId("WINST102")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty());
        when(workflowInstanceRepository.findByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(cancelledInstance));
        when(workflowDefinitionRepository.findLatestActiveByWorkflowCode("PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(sampleDefinition));
        when(workflowEngine.start(sampleDefinition, request)).thenReturn(newAttempt);
        when(workflowInstanceAuditRepository.findRecentByInstanceId(102L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(102L)).thenReturn(Collections.emptyMap());

        WorkflowInstanceResponse response = service.startInstance(request);

        assertNotNull(response);
        assertEquals("WINST102", response.getReferenceId());
        assertTrue(response.getCreated());
    }

    @Test
    @DisplayName("7. Concurrent start race condition hitting unique constraint should catch exception and return concurrently created instance")
    void testStartInstance_ConcurrentRaceCondition_RecoversGracefully() {
        StartWorkflowInstanceRequest request = StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .build();

        WorkflowInstance winnerInstance = WorkflowInstance.builder()
                .id(105L)
                .referenceId("WINST105")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        // First lookup sees empty (both threads race)
        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty()) // First check before insert
                .thenReturn(Optional.of(winnerInstance)); // Second check after unique constraint violation

        when(workflowInstanceRepository.findByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty());
        when(workflowDefinitionRepository.findLatestActiveByWorkflowCode("PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(sampleDefinition));

        // Engine throws unique constraint / duplicate key exception
        when(workflowEngine.start(sampleDefinition, request)).thenThrow(
                new DuplicateKeyException("duplicate key value violates unique constraint \"uq_workflow_inst_active_entity\"")
        );
        when(workflowInstanceAuditRepository.findRecentByInstanceId(105L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(105L)).thenReturn(Collections.emptyMap());

        WorkflowInstanceResponse response = service.startInstance(request);

        assertNotNull(response);
        assertEquals("WINST105", response.getReferenceId());
        assertFalse(response.getCreated(), "Should indicate instance was recovered from concurrent winner");
        assertFalse(response.getResumed());
    }

    @Test
    @DisplayName("8. Resuming PAUSED workflow instance by referenceId should restore state and set resumed=true")
    void testResumeInstance_ByReferenceId_WhenPaused_TransitionsToInProgress() {
        ResumeWorkflowInstanceRequest request = ResumeWorkflowInstanceRequest.builder()
                .instanceReferenceId("WINST100")
                .data(Map.of("taxId", "TAX999"))
                .actor("user-1")
                .build();

        WorkflowInstance pausedInstance = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_PAUSED)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        WorkflowInstance resumedInstance = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        when(workflowInstanceRepository.findByReferenceId("WINST100")).thenReturn(Optional.of(pausedInstance));
        when(workflowDefinitionRepository.findById(1L)).thenReturn(Optional.of(sampleDefinition));
        when(workflowEngine.resume(pausedInstance, request)).thenReturn(resumedInstance);
        when(workflowInstanceAuditRepository.findRecentByInstanceId(100L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(100L)).thenReturn(Map.of("taxId", "TAX999"));

        WorkflowInstanceResponse response = service.resumeInstance(request);

        assertNotNull(response);
        assertEquals("WINST100", response.getReferenceId());
        assertEquals(WorkflowConstants.INST_STATUS_IN_PROGRESS, response.getStatusCode());
        assertTrue(response.getResumed(), "Should indicate instance was resumed");
        assertFalse(response.getCreated());
        verify(workflowEngine, times(1)).resume(pausedInstance, request);
    }

    @Test
    @DisplayName("9. Resuming workflow instance by businessReferenceId and workflowCode")
    void testResumeInstance_ByBusinessRefAndWorkflowCode_ResumesActive() {
        ResumeWorkflowInstanceRequest request = ResumeWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .actor("user-1")
                .build();

        WorkflowInstance pausedInstance = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_PAUSED)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        WorkflowInstance resumedInstance = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_IN_PROGRESS)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(pausedInstance));
        when(workflowDefinitionRepository.findById(1L)).thenReturn(Optional.of(sampleDefinition));
        when(workflowEngine.resume(pausedInstance, request)).thenReturn(resumedInstance);
        when(workflowInstanceAuditRepository.findRecentByInstanceId(100L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(100L)).thenReturn(Collections.emptyMap());

        WorkflowInstanceResponse response = service.resumeInstance(request);

        assertNotNull(response);
        assertEquals("WINST100", response.getReferenceId());
        assertTrue(response.getResumed());
    }

    @Test
    @DisplayName("10. Resuming terminal completed workflow instance should throw InvalidWorkflowTransitionException")
    void testResumeInstance_TerminalCompleted_ThrowsException() {
        ResumeWorkflowInstanceRequest request = ResumeWorkflowInstanceRequest.builder()
                .instanceReferenceId("WINST100")
                .build();

        WorkflowInstance completedInstance = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .currentState("COMPLETED")
                .statusCode(WorkflowConstants.INST_STATUS_COMPLETED)
                .build();

        when(workflowInstanceRepository.findByReferenceId("WINST100")).thenReturn(Optional.of(completedInstance));
        when(workflowDefinitionRepository.findById(1L)).thenReturn(Optional.of(sampleDefinition));
        when(workflowEngine.resume(completedInstance, request)).thenThrow(
                new InvalidWorkflowTransitionException("COMPLETED", "RESUME", "Cannot resume workflow in terminal status")
        );

        assertThrows(InvalidWorkflowTransitionException.class, () -> service.resumeInstance(request));
    }

    @Test
    @DisplayName("11. findActiveInstance when active instance exists should return instance details without state change")
    void testFindActiveInstance_WhenPresent_ReturnsDetails() {
        FindActiveWorkflowInstanceRequest request = FindActiveWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-001")
                .build();

        WorkflowInstance activeInstance = WorkflowInstance.builder()
                .id(100L)
                .referenceId("WINST100")
                .workflowDefinitionId(1L)
                .workflowCode("PARTNER_ONBOARDING")
                .workflowVersion(1L)
                .businessReferenceId("PTY-PARTNER-001")
                .businessType("PARTY")
                .currentState("COMPANY_INFO")
                .statusCode(WorkflowConstants.INST_STATUS_PAUSED)
                .activeCode(WorkflowConstants.ACTIVE)
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-001", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.of(activeInstance));
        when(workflowDefinitionRepository.findById(1L)).thenReturn(Optional.of(sampleDefinition));
        when(workflowInstanceAuditRepository.findRecentByInstanceId(100L, 20)).thenReturn(Collections.emptyList());
        when(workflowEngine.getAccumulatedData(100L)).thenReturn(Collections.emptyMap());

        WorkflowInstanceResponse response = service.findActiveInstance(request);

        assertNotNull(response);
        assertEquals("WINST100", response.getReferenceId());
        assertEquals(WorkflowConstants.INST_STATUS_PAUSED, response.getStatusCode());
        assertFalse(response.getCreated());
        assertFalse(response.getResumed());
    }

    @Test
    @DisplayName("12. findActiveInstance when no active instance exists should throw WorkflowInstanceNotFoundException")
    void testFindActiveInstance_WhenAbsent_ThrowsNotFound() {
        FindActiveWorkflowInstanceRequest request = FindActiveWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING")
                .businessReferenceId("PTY-PARTNER-999")
                .build();

        when(workflowInstanceRepository.findActiveByBusinessReferenceIdAndWorkflowCode("PTY-PARTNER-999", "PARTNER_ONBOARDING"))
                .thenReturn(Optional.empty());

        assertThrows(WorkflowInstanceNotFoundException.class, () -> service.findActiveInstance(request));
    }
}
