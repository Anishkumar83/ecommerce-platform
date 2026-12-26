package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.workflow.AbstractIntegrationTest;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceAudit;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceData;
import com.ecommerce.platform.workflow.dto.request.CancelInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditSearchRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionSearchRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceSearchRequest;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceResponse;
import com.ecommerce.platform.workflow.exception.WorkflowConcurrencyException;
import com.ecommerce.platform.workflow.service.WorkflowInstanceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/** Exercises every workflow repository's real SQL against PostgreSQL; each test rolls back. */
@SpringBootTest
@Transactional
class WorkflowRepositoriesIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WorkflowDefinitionRepository definitions;
    @Autowired private WorkflowInstanceRepository instances;
    @Autowired private WorkflowInstanceDataRepository instanceData;
    @Autowired private WorkflowInstanceAuditRepository audits;
    @Autowired private WorkflowInstanceService instanceService;

    private static String unique(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    private WorkflowDefinition newDefinition() {
        return definitions.save(WorkflowDefinition.builder().referenceId(unique("WDEF")).workflowCode(unique("IT_FLOW_"))
                .workflowName("It flow").description("Integration").statusCode("DRAFT").activeCode("ACTV")
                .configurationJson("{\"initialState\":\"A\"}").createdBy("IT").updatedBy("IT").build());
    }

    private WorkflowInstance newInstance() {
        WorkflowDefinition def = newDefinition();
        return instances.save(WorkflowInstance.builder().referenceId(unique("WINST")).workflowDefinitionId(def.getId())
                .workflowCode(def.getWorkflowCode()).workflowVersion(1L).businessReferenceId(unique("PTY")).businessType("PARTY")
                .currentState("A").statusCode("IN_PROGRESS").activeCode("ACTV").startedBy("IT").createdBy("IT").updatedBy("IT").build());
    }

    @Test
    void dailyRunsCountsRunsStartedToday() {
        long before = instances.getDailyRuns().getLast().started();
        newInstance();
        var days = instances.getDailyRuns();
        assertEquals(30, days.size());
        assertEquals(before + 1, days.getLast().started());
    }

    @Test
    void seededOnboardingDefinitionKeepsRuntimePlaceholders() {
        WorkflowDefinition seeded = definitions.findLatestActiveByWorkflowCode("PARTNER_ONBOARDING").orElseThrow();
        assertEquals(2L, seeded.getVersion());
        assertTrue(seeded.getConfigurationJson().contains("${businessReferenceId}"));
    }

    @Test
    void draftNeverReplacesThePublishedVersionForNewRuns() {
        WorkflowDefinition published = newDefinition();
        published.setStatusCode("PUBLISHED");
        definitions.update(published);
        definitions.save(WorkflowDefinition.builder().referenceId(unique("WDEF")).workflowCode(published.getWorkflowCode())
                .workflowName("Next").version(99L).statusCode("DRAFT").activeCode("ACTV").configurationJson("{}")
                .createdBy("IT").updatedBy("IT").build());
        assertEquals(published.getReferenceId(), definitions.findLatestActiveByWorkflowCode(published.getWorkflowCode()).orElseThrow().getReferenceId());
    }

    @Test
    void definitionUpdateAndSearch() {
        WorkflowDefinition def = newDefinition();
        def.setWorkflowName("Renamed flow");
        assertEquals(1, definitions.update(def));
        assertEquals("Renamed flow", definitions.findById(def.getId()).orElseThrow().getWorkflowName());
        assertEquals(1, definitions.search(WorkflowDefinitionSearchRequest.builder()
                .query(def.getWorkflowCode().toLowerCase()).statusCode("DRAFT").build()).getTotalElements());
    }

    @Test
    void instanceUpdateConflictAndSearch() {
        WorkflowInstance instance = newInstance();
        WorkflowInstance stale = instances.findById(instance.getId()).orElseThrow();
        instance.setCurrentState("B");
        instances.update(instance);
        assertEquals(1L, instance.getVersion());
        assertEquals("B", instances.findByReferenceId(instance.getReferenceId()).orElseThrow().getCurrentState());
        assertThrows(WorkflowConcurrencyException.class, () -> instances.update(stale));
        assertEquals(1, instances.search(WorkflowInstanceSearchRequest.builder()
                .businessReferenceId(instance.getBusinessReferenceId().toLowerCase()).currentState("B").build()).getTotalElements());
    }

    @Test
    void instanceDataUpsertsAndAuditPersistsJson() {
        WorkflowInstance instance = newInstance();
        for (String json : new String[]{"{\"v\":1}", "{\"v\":2}"}) {
            instanceData.upsert(WorkflowInstanceData.builder().referenceId(unique("WDATA")).workflowInstanceId(instance.getId())
                    .stateCode("A").dataJson(json).createdBy("IT").updatedBy("IT").build());
        }
        WorkflowInstanceData stored = instanceData.findByInstanceIdAndStateCode(instance.getId(), "A").orElseThrow();
        assertEquals(1, instanceData.findAllByInstanceId(instance.getId()).size());
        assertEquals(1L, stored.getVersion());
        assertTrue(stored.getDataJson().contains("2"));

        audits.save(WorkflowInstanceAudit.builder().referenceId(unique("WAUD")).workflowInstanceId(instance.getId()).stateCode("A")
                .eventCode("IT_EVENT").statusCode("SUCCESS").performedBy("It-User").build());
        assertEquals(1, audits.search(WorkflowAuditSearchRequest.builder().workflowInstanceId(instance.getId())
                .performedBy("it-user").build()).getTotalElements());
        assertEquals(1, audits.findRecentByInstanceId(instance.getId(), 5).size());
    }

    @Test
    void engineStartsAndCancelsSeededWorkflow() {
        WorkflowInstanceResponse started = instanceService.startInstance(StartWorkflowInstanceRequest.builder()
                .workflowCode("PARTNER_ONBOARDING").businessReferenceId(unique("PTY")).businessType("PARTNER").actor("IT").build());
        assertNotNull(started.getReferenceId());
        WorkflowInstanceResponse cancelled = instanceService.cancelInstance(CancelInstanceRequest.builder()
                .instanceReferenceId(started.getReferenceId()).reason("it").actor("IT").build());
        assertEquals("CANCELLED", cancelled.getStatusCode());
    }
}
