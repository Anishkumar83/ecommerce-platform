package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.workflow.exception.GlobalExceptionHandler;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceAuditResponse;
import com.ecommerce.platform.workflow.exception.WorkflowInstanceNotFoundException;
import com.ecommerce.platform.workflow.service.WorkflowAuditService;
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
class WorkflowAuditControllerTest {

    @Mock private WorkflowAuditService workflowAuditService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        WorkflowAuditController controller = new WorkflowAuditController();
        controller.setWorkflowAuditService(workflowAuditService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/workflow/audits" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void searchesAudits() throws Exception {
        when(workflowAuditService.searchAudits(any())).thenReturn(PageDto.of(List.of(WorkflowInstanceAuditResponse.builder().build()), 0, 10, 1L, 1));
        call("/search", "{\"stateCode\":\"A\",\"page\":0,\"size\":10}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }

    @Test
    void getsAudit() throws Exception {
        when(workflowAuditService.getAudit(any())).thenReturn(WorkflowInstanceAuditResponse.builder().referenceId("AUD1").build());
        call("/get", "{\"referenceId\":\"AUD1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.referenceId").value("AUD1"));
    }

    @Test
    void mapsUnknownAuditTo404() throws Exception {
        when(workflowAuditService.getAudit(any())).thenThrow(new WorkflowInstanceNotFoundException("missing"));
        call("/get", "{\"referenceId\":\"NOPE\"}").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("WORKFLOW_INSTANCE_NOT_FOUND"));
    }
}
