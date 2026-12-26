package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.workflow.exception.GlobalExceptionHandler;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionSummaryResponse;
import com.ecommerce.platform.workflow.exception.WorkflowDefinitionNotFoundException;
import com.ecommerce.platform.workflow.exception.WorkflowValidationException;
import com.ecommerce.platform.workflow.service.WorkflowDefinitionService;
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
class WorkflowDefinitionControllerTest {

    @Mock private WorkflowDefinitionService workflowDefinitionService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        WorkflowDefinitionController controller = new WorkflowDefinitionController();
        controller.setWorkflowDefinitionService(workflowDefinitionService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/workflow/definitions" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void savesDefinition() throws Exception {
        when(workflowDefinitionService.saveDefinition(any())).thenReturn(WorkflowDefinitionResponse.builder().referenceId("DEF1").build());
        call("/save", "{\"workflowCode\":\"F\",\"workflowName\":\"Flow\",\"configuration\":{\"initialState\":\"A\"}}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("DEFINITION_SAVED"))
                .andExpect(jsonPath("$.data.referenceId").value("DEF1"));
    }

    @Test
    void createsDefinition() throws Exception {
        when(workflowDefinitionService.createDefinition(any())).thenReturn(WorkflowDefinitionResponse.builder().referenceId("DEF1").build());
        call("/create", "{\"workflowCode\":\"F\",\"workflowName\":\"Flow\",\"configuration\":{\"initialState\":\"A\"}}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("DEFINITION_CREATED"))
                .andExpect(jsonPath("$.data.referenceId").value("DEF1"));
    }

    @Test
    void publishesDefinition() throws Exception {
        when(workflowDefinitionService.publishDefinition(any())).thenReturn(WorkflowDefinitionResponse.builder().referenceId("DEF1").build());
        call("/publish", "{\"referenceId\":\"DEF1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("DEFINITION_PUBLISHED"))
                .andExpect(jsonPath("$.data.referenceId").value("DEF1"));
    }

    @Test
    void createsVersion() throws Exception {
        when(workflowDefinitionService.createVersion(any())).thenReturn(WorkflowDefinitionResponse.builder().referenceId("DEF1").build());
        call("/create-version", "{\"workflowCode\":\"F\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("VERSION_CREATED"))
                .andExpect(jsonPath("$.data.referenceId").value("DEF1"));
    }

    @Test
    void retireAliasesShareOneHandler() throws Exception {
        when(workflowDefinitionService.retireDefinition(any())).thenReturn(WorkflowDefinitionResponse.builder().referenceId("DEF1").build());
        for (String path : List.of("/retire", "/delete", "/inactivate")) {
            call(path, "{\"referenceId\":\"DEF1\"}").andExpect(status().isOk()).andExpect(jsonPath("$.code").value("DEFINITION_RETIRED"));
        }
    }

    @Test
    void rejectsMissingConfiguration() throws Exception {
        call("/create", "{\"workflowCode\":\"F\",\"workflowName\":\"Flow\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        verifyNoInteractions(workflowDefinitionService);
    }

    @Test
    void mapsUnknownDefinitionTo404() throws Exception {
        when(workflowDefinitionService.getDefinition(any())).thenThrow(new WorkflowDefinitionNotFoundException("missing"));
        call("/detail", "{\"referenceId\":\"NOPE\"}").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("WORKFLOW_DEFINITION_NOT_FOUND"));
    }

    @Test
    void mapsInvalidConfigurationTo400() throws Exception {
        when(workflowDefinitionService.publishDefinition(any())).thenThrow(new WorkflowValidationException("bad", List.of("no terminal state")));
        call("/publish", "{\"referenceId\":\"DEF1\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("WORKFLOW_VALIDATION_FAILED"));
    }

    @Test
    void searchesDefinitions() throws Exception {
        when(workflowDefinitionService.searchDefinitions(any())).thenReturn(PageDto.of(List.of(WorkflowDefinitionSummaryResponse.builder().build()), 0, 10, 1L, 1));
        call("/search", "{\"page\":0,\"size\":10}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }
}
