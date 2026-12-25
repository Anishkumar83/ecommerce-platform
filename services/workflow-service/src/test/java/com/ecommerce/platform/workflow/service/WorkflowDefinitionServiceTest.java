package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.dto.request.CreateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.CreateWorkflowVersionRequest;
import com.ecommerce.platform.workflow.dto.request.PublishWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.RetireWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.SaveWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.UpdateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionSearchRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionVersionsRequest;
import com.ecommerce.platform.workflow.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionSummaryResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.engine.WorkflowValidator;
import com.ecommerce.platform.workflow.exception.WorkflowDefinitionNotFoundException;
import com.ecommerce.platform.workflow.exception.WorkflowValidationException;
import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.FieldConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.TransitionConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowDefinitionRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("WorkflowDefinitionService Tests")
class WorkflowDefinitionServiceTest {

    @Mock
    private WorkflowDefinitionRepository workflowDefinitionRepository;

    @Mock
    private WorkflowValidator workflowValidator;

    private WorkflowDefinitionServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new WorkflowDefinitionServiceImpl();
        service.setWorkflowDefinitionRepository(workflowDefinitionRepository);
        service.setWorkflowValidator(workflowValidator);
    }

    @Test
    @DisplayName("Should create workflow definition as DRAFT with version 1")
    void testCreateDefinitionSuccess() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("CREATOR_ONBOARDING")
                .workflowName("Creator Onboarding Process")
                .initialState("BASIC_DETAILS")
                .states(List.of(
                        StateConfig.builder()
                                .stateCode("BASIC_DETAILS")
                                .stateName("Basic Details")
                                .stateType(WorkflowConstants.STATE_TYPE_INPUT)
                                .fields(List.of(
                                        FieldConfig.builder().fieldCode("legalName").fieldName("Legal Name").required(true).build()
                                    ))
                                .actions(List.of(
                                        ActionConfig.builder().actionCode("SUBMIT").actionName("Submit Application").build()
                                ))
                                .transitions(List.of(
                                        TransitionConfig.builder().fromState("BASIC_DETAILS").toState("APPROVED").actionCode("SUBMIT").build()
                                ))
                                .build(),
                        StateConfig.builder()
                                .stateCode("APPROVED")
                                .stateName("Approved")
                                .stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS)
                                .build()
                ))
                .build();

        CreateWorkflowDefinitionRequest request = CreateWorkflowDefinitionRequest.builder()
                .workflowCode("CREATOR_ONBOARDING")
                .workflowName("Creator Onboarding Process")
                .description("Generic creator workflow")
                .configuration(config)
                .actor("admin")
                .build();

        when(workflowDefinitionRepository.findDraftByWorkflowCode("CREATOR_ONBOARDING")).thenReturn(Optional.empty());
        when(workflowDefinitionRepository.findMaxVersionByWorkflowCode("CREATOR_ONBOARDING")).thenReturn(Optional.empty());

        WorkflowDefinition saved = WorkflowDefinition.builder()
                .id(1L)
                .referenceId("WDEF20260927000000001")
                .workflowCode("CREATOR_ONBOARDING")
                .workflowName("Creator Onboarding Process")
                .description("Generic creator workflow")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(config))
                .createdBy("admin")
                .createdAt(Instant.now())
                .build();

        when(workflowDefinitionRepository.save(any(WorkflowDefinition.class))).thenReturn(saved);

        WorkflowDefinitionResponse response = service.createDefinition(request);

        assertNotNull(response);
        assertEquals("WDEF20260927000000001", response.getReferenceId());
        assertEquals("CREATOR_ONBOARDING", response.getWorkflowCode());
        assertEquals(1L, response.getVersion());
        assertEquals(WorkflowConstants.DEF_STATUS_DRAFT, response.getStatusCode());
        assertEquals(2, response.getTotalStates());
        verify(workflowDefinitionRepository, times(1)).save(any(WorkflowDefinition.class));
    }

    @Test
    @DisplayName("Should throw WorkflowValidationException when draft already exists")
    void testCreateDefinitionDraftConflictThrowsWorkflowValidationException() {
        WorkflowDefinition existingDraft = WorkflowDefinition.builder()
                .id(1L)
                .referenceId("WDEF_DRAFT_1")
                .workflowCode("CREATOR_ONBOARDING")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .build();

        when(workflowDefinitionRepository.findDraftByWorkflowCode("CREATOR_ONBOARDING"))
                .thenReturn(Optional.of(existingDraft));

        CreateWorkflowDefinitionRequest request = CreateWorkflowDefinitionRequest.builder()
                .workflowCode("CREATOR_ONBOARDING")
                .workflowName("Creator Onboarding")
                .build();

        assertThrows(WorkflowValidationException.class, () -> service.createDefinition(request));
        verify(workflowDefinitionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should reject updates to published workflow definition (immutability)")
    void testUpdateDefinitionPublishedThrowsWorkflowValidationException() {
        WorkflowDefinition published = WorkflowDefinition.builder()
                .id(10L)
                .referenceId("WDEF_PUB_1")
                .workflowCode("SELLER_ONBOARDING")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_PUBLISHED)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson("{}")
                .build();

        when(workflowDefinitionRepository.findByReferenceId("WDEF_PUB_1")).thenReturn(Optional.of(published));

        UpdateWorkflowDefinitionRequest req = UpdateWorkflowDefinitionRequest.builder()
                .referenceId("WDEF_PUB_1")
                .workflowName("Updated Name")
                .build();

        assertThrows(WorkflowValidationException.class, () -> service.updateDefinition(req));
        verify(workflowDefinitionRepository, never()).update(any());
    }

    @Test
    @DisplayName("Should reject updates to retired workflow definition")
    void testUpdateDefinitionRetiredThrowsWorkflowValidationException() {
        WorkflowDefinition retired = WorkflowDefinition.builder()
                .id(11L)
                .referenceId("WDEF_RET_1")
                .workflowCode("SELLER_ONBOARDING")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_RETIRED)
                .activeCode(WorkflowConstants.INACTIVE)
                .configurationJson("{}")
                .build();

        when(workflowDefinitionRepository.findByReferenceId("WDEF_RET_1")).thenReturn(Optional.of(retired));

        UpdateWorkflowDefinitionRequest req = UpdateWorkflowDefinitionRequest.builder()
                .referenceId("WDEF_RET_1")
                .workflowName("Updated Name")
                .build();

        assertThrows(WorkflowValidationException.class, () -> service.updateDefinition(req));
        verify(workflowDefinitionRepository, never()).update(any());
    }

    @Test
    @DisplayName("Should create new draft version branched from published definition")
    void testCreateVersionSuccess() {
        WorkflowConfig baseConfig = WorkflowConfig.builder()
                .workflowCode("ORDER_FLOW")
                .workflowName("Order Workflow")
                .version(1L)
                .initialState("CREATED")
                .states(List.of(
                        StateConfig.builder().stateCode("CREATED").stateName("Created").stateType(WorkflowConstants.STATE_TYPE_INITIAL).build()
                ))
                .build();

        WorkflowDefinition baseDef = WorkflowDefinition.builder()
                .id(50L)
                .referenceId("WDEF_ORDER_V1")
                .workflowCode("ORDER_FLOW")
                .workflowName("Order Workflow")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_PUBLISHED)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(baseConfig))
                .build();

        when(workflowDefinitionRepository.findDraftByWorkflowCode("ORDER_FLOW")).thenReturn(Optional.empty());
        when(workflowDefinitionRepository.findByReferenceId("WDEF_ORDER_V1")).thenReturn(Optional.of(baseDef));
        when(workflowDefinitionRepository.findMaxVersionByWorkflowCode("ORDER_FLOW")).thenReturn(Optional.of(1L));

        when(workflowDefinitionRepository.save(any(WorkflowDefinition.class))).thenAnswer(invocation -> {
            WorkflowDefinition def = invocation.getArgument(0);
            def.setId(51L);
            return def;
        });

        CreateWorkflowVersionRequest request = CreateWorkflowVersionRequest.builder()
                .workflowCode("ORDER_FLOW")
                .referenceId("WDEF_ORDER_V1")
                .actor("workflow-admin")
                .description("Version 2 with enhanced payment step")
                .build();

        WorkflowDefinitionResponse response = service.createVersion(request);

        assertNotNull(response);
        assertEquals("ORDER_FLOW", response.getWorkflowCode());
        assertEquals(2L, response.getVersion());
        assertEquals(WorkflowConstants.DEF_STATUS_DRAFT, response.getStatusCode());
        verify(workflowDefinitionRepository, times(1)).save(any(WorkflowDefinition.class));
    }

    @Test
    @DisplayName("Should reject creating new version if a draft already exists")
    void testCreateVersionDraftConflictThrowsWorkflowValidationException() {
        WorkflowDefinition draft = WorkflowDefinition.builder()
                .id(52L)
                .referenceId("WDEF_DRAFT_2")
                .workflowCode("ORDER_FLOW")
                .version(2L)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .build();

        when(workflowDefinitionRepository.findDraftByWorkflowCode("ORDER_FLOW")).thenReturn(Optional.of(draft));

        CreateWorkflowVersionRequest request = CreateWorkflowVersionRequest.builder()
                .workflowCode("ORDER_FLOW")
                .build();

        assertThrows(WorkflowValidationException.class, () -> service.createVersion(request));
        verify(workflowDefinitionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should retire published workflow definition")
    void testRetireDefinitionByReferenceIdSuccess() {
        WorkflowDefinition published = WorkflowDefinition.builder()
                .id(60L)
                .referenceId("WDEF_PUB_RET")
                .workflowCode("KYC_FLOW")
                .version(2L)
                .statusCode(WorkflowConstants.DEF_STATUS_PUBLISHED)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson("{}")
                .build();

        when(workflowDefinitionRepository.findByReferenceId("WDEF_PUB_RET")).thenReturn(Optional.of(published));
        when(workflowDefinitionRepository.update(any(WorkflowDefinition.class))).thenReturn(1);

        RetireWorkflowDefinitionRequest req = RetireWorkflowDefinitionRequest.builder()
                .referenceId("WDEF_PUB_RET")
                .reason("Deprecated flow")
                .actor("lead-architect")
                .build();

        WorkflowDefinitionResponse response = service.retireDefinition(req);

        assertNotNull(response);
        assertEquals(WorkflowConstants.DEF_STATUS_RETIRED, response.getStatusCode());
        assertEquals(WorkflowConstants.INACTIVE, response.getActiveCode());
        verify(workflowDefinitionRepository, times(1)).update(any(WorkflowDefinition.class));
    }

    @Test
    @DisplayName("Should return all version summaries for a workflow code")
    void testGetVersionsSuccess() {
        WorkflowDefinition v1 = WorkflowDefinition.builder()
                .id(1L)
                .referenceId("WDEF_V1")
                .workflowCode("KYC_FLOW")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_RETIRED)
                .configurationJson("{\"states\":[{\"stateCode\":\"START\"}]}")
                .build();

        WorkflowDefinition v2 = WorkflowDefinition.builder()
                .id(2L)
                .referenceId("WDEF_V2")
                .workflowCode("KYC_FLOW")
                .version(2L)
                .statusCode(WorkflowConstants.DEF_STATUS_PUBLISHED)
                .configurationJson("{\"states\":[{\"stateCode\":\"START\"},{\"stateCode\":\"END\"}]}")
                .build();

        when(workflowDefinitionRepository.findVersionsByWorkflowCode("KYC_FLOW")).thenReturn(List.of(v2, v1));

        WorkflowDefinitionVersionsRequest req = WorkflowDefinitionVersionsRequest.builder()
                .workflowCode("KYC_FLOW")
                .build();

        List<WorkflowDefinitionSummaryResponse> versions = service.getVersions(req);

        assertEquals(2, versions.size());
        assertEquals(2L, versions.get(0).getVersion());
        assertEquals(1L, versions.get(1).getVersion());
    }

    @Test
    @DisplayName("Should route saveDefinition to update when referenceId provided")
    void testSaveDefinitionRoutesToUpdateWhenReferenceIdProvided() {
        WorkflowDefinition draft = WorkflowDefinition.builder()
                .id(70L)
                .referenceId("WDEF_DRAFT_SAVE")
                .workflowCode("PAYMENT_FLOW")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .configurationJson("{}")
                .build();

        when(workflowDefinitionRepository.findByReferenceId("WDEF_DRAFT_SAVE")).thenReturn(Optional.of(draft));
        when(workflowDefinitionRepository.update(any(WorkflowDefinition.class))).thenReturn(1);

        SaveWorkflowDefinitionRequest req = SaveWorkflowDefinitionRequest.builder()
                .referenceId("WDEF_DRAFT_SAVE")
                .workflowCode("PAYMENT_FLOW")
                .workflowName("Payment Processing")
                .build();

        WorkflowDefinitionResponse response = service.saveDefinition(req);

        assertNotNull(response);
        assertEquals("Payment Processing", response.getWorkflowName());
        verify(workflowDefinitionRepository, times(1)).update(any(WorkflowDefinition.class));
    }

    @Test
    @DisplayName("Should return correct definition statistics")
    void testGetDefinitionStatsSuccess() {
        when(workflowDefinitionRepository.countTotal()).thenReturn(10L);
        when(workflowDefinitionRepository.countByActiveCode(WorkflowConstants.ACTIVE)).thenReturn(8L);
        when(workflowDefinitionRepository.countByStatusCode(WorkflowConstants.DEF_STATUS_PUBLISHED)).thenReturn(6L);
        when(workflowDefinitionRepository.countByStatusCode(WorkflowConstants.DEF_STATUS_DRAFT)).thenReturn(2L);

        Map<String, Object> stats = service.getDefinitionStats();

        assertEquals(10L, stats.get("total"));
        assertEquals(8L, stats.get("active"));
        assertEquals(6L, stats.get("published"));
        assertEquals(2L, stats.get("draft"));
    }

    @Test
    @DisplayName("Should publish valid workflow definition")
    void testPublishDefinitionSuccess() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("PARTY_KYC")
                .workflowName("Party KYC Process")
                .initialState("SUBMIT_DOCS")
                .states(List.of(
                        StateConfig.builder().stateCode("SUBMIT_DOCS").stateName("Submit Documents").stateType(WorkflowConstants.STATE_TYPE_INPUT).build(),
                        StateConfig.builder().stateCode("VERIFIED").stateName("Verified").stateType(WorkflowConstants.STATE_TYPE_TERMINAL_SUCCESS).build()
                ))
                .build();

        WorkflowDefinition existing = WorkflowDefinition.builder()
                .id(2L)
                .referenceId("WDEF002")
                .workflowCode("PARTY_KYC")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        when(workflowDefinitionRepository.findByReferenceId("WDEF002")).thenReturn(Optional.of(existing));
        when(workflowValidator.validate(any())).thenReturn(WorkflowValidationResponse.success());
        when(workflowDefinitionRepository.update(any(WorkflowDefinition.class))).thenReturn(1);

        PublishWorkflowDefinitionRequest pubReq = PublishWorkflowDefinitionRequest.builder()
                .referenceId("WDEF002")
                .actor("compliance-lead")
                .build();

        WorkflowDefinitionResponse response = service.publishDefinition(pubReq);

        assertNotNull(response);
        assertEquals(WorkflowConstants.DEF_STATUS_PUBLISHED, response.getStatusCode());
        verify(workflowDefinitionRepository, times(1)).update(any(WorkflowDefinition.class));
    }

    @Test
    @DisplayName("Should fail publishing if graph validation returns errors")
    void testPublishDefinitionValidationFailure() {
        WorkflowDefinition existing = WorkflowDefinition.builder()
                .id(3L)
                .referenceId("WDEF003")
                .workflowCode("BROKEN_FLOW")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .configurationJson("{}")
                .build();

        when(workflowDefinitionRepository.findByReferenceId("WDEF003")).thenReturn(Optional.of(existing));
        when(workflowValidator.validate(any())).thenReturn(WorkflowValidationResponse.builder()
                .valid(false)
                .errors(List.of("No initial state defined"))
                .build());

        PublishWorkflowDefinitionRequest pubReq = PublishWorkflowDefinitionRequest.builder()
                .referenceId("WDEF003")
                .build();

        assertThrows(WorkflowValidationException.class, () -> service.publishDefinition(pubReq));
    }

    @Test
    @DisplayName("Should throw WorkflowDefinitionNotFoundException when definition not found")
    void testGetDefinitionNotFound() {
        when(workflowDefinitionRepository.findByReferenceId("WDEF_MISSING")).thenReturn(Optional.empty());

        WorkflowDefinitionDetailRequest req = WorkflowDefinitionDetailRequest.builder()
                .referenceId("WDEF_MISSING")
                .build();

        assertThrows(WorkflowDefinitionNotFoundException.class, () -> service.getDefinition(req));
    }

    @Test
    @DisplayName("Should inactivate workflow definition by referenceId without truncating data")
    void testRetireDefinitionByReferenceId() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("TEST_INACTV")
                .workflowName("Inactivate Flow")
                .initialState("START")
                .states(List.of(StateConfig.builder().stateCode("START").stateName("Start").stateType(WorkflowConstants.STATE_TYPE_INPUT).build()))
                .build();

        WorkflowDefinition def = WorkflowDefinition.builder()
                .id(10L)
                .referenceId("WDEF_TO_RETIRE")
                .workflowCode("TEST_INACTV")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_ACTIVE)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        when(workflowDefinitionRepository.findByReferenceId("WDEF_TO_RETIRE")).thenReturn(Optional.of(def));
        when(workflowDefinitionRepository.update(any(WorkflowDefinition.class))).thenReturn(1);

        RetireWorkflowDefinitionRequest req = RetireWorkflowDefinitionRequest.builder()
                .referenceId("WDEF_TO_RETIRE")
                .actor("admin")
                .reason("Decommissioned")
                .build();

        WorkflowDefinitionResponse response = service.retireDefinition(req);

        assertNotNull(response);
        assertEquals(WorkflowConstants.DEF_STATUS_RETIRED, response.getStatusCode());
        assertEquals(WorkflowConstants.INACTIVE, response.getActiveCode());
        verify(workflowDefinitionRepository, times(1)).update(any(WorkflowDefinition.class));
    }

    @Test
    @DisplayName("Should inactivate all versions for a workflow code when retiring by code alone")
    void testRetireDefinitionByWorkflowCode() {
        WorkflowConfig config = WorkflowConfig.builder()
                .workflowCode("PARTY_RETIRE_CODE")
                .workflowName("Retire Code Flow")
                .initialState("START")
                .states(List.of(StateConfig.builder().stateCode("START").stateName("Start").stateType(WorkflowConstants.STATE_TYPE_INPUT).build()))
                .build();

        WorkflowDefinition v1 = WorkflowDefinition.builder()
                .id(11L)
                .referenceId("WDEF_V1")
                .workflowCode("PARTY_RETIRE_CODE")
                .version(1L)
                .statusCode(WorkflowConstants.DEF_STATUS_PUBLISHED)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        WorkflowDefinition v2 = WorkflowDefinition.builder()
                .id(12L)
                .referenceId("WDEF_V2")
                .workflowCode("PARTY_RETIRE_CODE")
                .version(2L)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(config))
                .build();

        when(workflowDefinitionRepository.findVersionsByWorkflowCode("PARTY_RETIRE_CODE")).thenReturn(List.of(v1, v2));
        when(workflowDefinitionRepository.update(any(WorkflowDefinition.class))).thenReturn(1);

        RetireWorkflowDefinitionRequest req = RetireWorkflowDefinitionRequest.builder()
                .workflowCode("PARTY_RETIRE_CODE")
                .actor("admin")
                .reason("Decommission entire workflow")
                .build();

        WorkflowDefinitionResponse response = service.retireDefinition(req);

        assertNotNull(response);
        assertEquals(WorkflowConstants.DEF_STATUS_RETIRED, response.getStatusCode());
        assertEquals(WorkflowConstants.INACTIVE, response.getActiveCode());
        // Verify update was called for both versions
        verify(workflowDefinitionRepository, times(2)).update(any(WorkflowDefinition.class));
    }
}
