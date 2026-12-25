package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.workflow.exception.GlobalExceptionHandler;
import com.ecommerce.platform.workflow.dto.response.WorkflowSimulationResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.exception.WorkflowValidationException;
import com.ecommerce.platform.workflow.service.WorkflowDefinitionService;
import com.ecommerce.platform.workflow.service.WorkflowSimulatorService;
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
class WorkflowSimulatorControllerTest {

    @Mock private WorkflowSimulatorService workflowSimulatorService;
    @Mock private WorkflowDefinitionService workflowDefinitionService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        WorkflowSimulatorController controller = new WorkflowSimulatorController();
        controller.setWorkflowSimulatorService(workflowSimulatorService);
        controller.setWorkflowDefinitionService(workflowDefinitionService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/workflow/simulator" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void runsSimulation() throws Exception {
        when(workflowSimulatorService.simulate(any())).thenReturn(WorkflowSimulationResponse.builder().build());
        call("/run", "{\"autoRunSystemTasks\":true}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("SIMULATION_COMPLETED"));
    }

    @Test
    void validatesThroughDefinitionService() throws Exception {
        when(workflowDefinitionService.validateDefinition(any())).thenReturn(WorkflowValidationResponse.builder().build());
        call("/validate", "{}").andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void mapsInvalidConfigurationTo400() throws Exception {
        when(workflowSimulatorService.simulate(any())).thenThrow(new WorkflowValidationException("bad", List.of()));
        call("/run", "{\"autoRunSystemTasks\":true}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("WORKFLOW_VALIDATION_FAILED"));
    }
}
