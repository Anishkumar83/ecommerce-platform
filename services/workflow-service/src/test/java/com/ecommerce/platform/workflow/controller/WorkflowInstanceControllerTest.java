package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.workflow.exception.GlobalExceptionHandler;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceResponse;
import com.ecommerce.platform.workflow.exception.InvalidWorkflowTransitionException;
import com.ecommerce.platform.workflow.exception.WorkflowConcurrencyException;
import com.ecommerce.platform.workflow.exception.WorkflowInstanceNotFoundException;
import com.ecommerce.platform.workflow.service.WorkflowInstanceService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class WorkflowInstanceControllerTest {

    @Mock private WorkflowInstanceService workflowInstanceService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        WorkflowInstanceController controller = new WorkflowInstanceController();
        controller.setWorkflowInstanceService(workflowInstanceService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/workflow/instances" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void startDistinguishesNewFromReusedInstance() throws Exception {
        when(workflowInstanceService.startInstance(any()))
                .thenReturn(WorkflowInstanceResponse.builder().created(true).build(), WorkflowInstanceResponse.builder().created(false).build());
        call("/start", "{\"workflowCode\":\"F\",\"businessReferenceId\":\"PTY1\",\"businessType\":\"PARTY\"}").andExpect(jsonPath("$.code").value("WORKFLOW_STARTED"));
        call("/start", "{\"workflowCode\":\"F\",\"businessReferenceId\":\"PTY1\",\"businessType\":\"PARTY\"}").andExpect(jsonPath("$.code").value("WORKFLOW_REUSED"));
    }

    @Test
    void startRequiresBusinessReference() throws Exception {
        call("/start", "{\"workflowCode\":\"F\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        verifyNoInteractions(workflowInstanceService);
    }

    @Test
    void resumesInstance() throws Exception {
        when(workflowInstanceService.resumeInstance(any())).thenReturn(WorkflowInstanceResponse.builder().referenceId("INS1").build());
        call("/resume", "{\"instanceReferenceId\":\"INS1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("WORKFLOW_RESUMED"));
    }

    @Test
    void savesDraft() throws Exception {
        when(workflowInstanceService.saveDraft(any())).thenReturn(WorkflowInstanceResponse.builder().referenceId("INS1").build());
        call("/save-draft", "{\"instanceReferenceId\":\"INS1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("DRAFT_SAVED"));
    }

    @Test
    void retriesTask() throws Exception {
        when(workflowInstanceService.retryTask(any())).thenReturn(WorkflowInstanceResponse.builder().referenceId("INS1").build());
        call("/retry", "{\"instanceReferenceId\":\"INS1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("TASK_RETRIED"));
    }

    @Test
    void cancelsInstance() throws Exception {
        when(workflowInstanceService.cancelInstance(any())).thenReturn(WorkflowInstanceResponse.builder().referenceId("INS1").build());
        call("/cancel", "{\"instanceReferenceId\":\"INS1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("WORKFLOW_CANCELLED"));
    }

    @Test
    void executesAction() throws Exception {
        when(workflowInstanceService.executeAction(any())).thenReturn(WorkflowInstanceResponse.builder().referenceId("INS1").build());
        call("/execute-action", "{\"instanceReferenceId\":\"INS1\",\"actionCode\":\"GO\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("ACTION_EXECUTED"));
    }

    @Test
    void mapsInvalidTransitionTo400() throws Exception {
        InvalidWorkflowTransitionException ex = mock(InvalidWorkflowTransitionException.class);
        when(ex.getErrorCode()).thenReturn("INVALID_TRANSITION");
        when(workflowInstanceService.executeAction(any())).thenThrow(ex);
        call("/execute-action", "{\"instanceReferenceId\":\"INS1\",\"actionCode\":\"GO\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));
    }

    @Test
    void mapsConcurrentChangeTo409() throws Exception {
        when(workflowInstanceService.executeAction(any())).thenThrow(new WorkflowConcurrencyException("stale"));
        call("/execute-action", "{\"instanceReferenceId\":\"INS1\",\"actionCode\":\"GO\"}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("OPTIMISTIC_LOCK_CONFLICT"));
    }

    @Test
    void mapsUnknownInstanceTo404() throws Exception {
        when(workflowInstanceService.getInstance(any())).thenThrow(new WorkflowInstanceNotFoundException("missing"));
        call("/get", "{\"referenceId\":\"NOPE\"}").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("WORKFLOW_INSTANCE_NOT_FOUND"));
    }
}
