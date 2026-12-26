package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.workflow.dto.request.SimulateWorkflowRequest;
import com.ecommerce.platform.workflow.dto.request.ValidateWorkflowDefinitionRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowSimulationResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.service.WorkflowDefinitionService;
import com.ecommerce.platform.workflow.service.WorkflowSimulatorService;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@Setter
@NoArgsConstructor
@RestController
@RequestMapping("/api/v1/workflow/simulator")
public class WorkflowSimulatorController {

    private WorkflowSimulatorService workflowSimulatorService;
    private WorkflowDefinitionService workflowDefinitionService;

    @PostMapping("/run")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowSimulationResponse> simulateWorkflow(@RequestBody SimulateWorkflowRequest request) {
        log.info("API POST /api/v1/workflow/simulator/run");
        WorkflowSimulationResponse response = workflowSimulatorService.simulate(request);
        return ApiResponse.success("SIMULATION_COMPLETED", "Workflow simulation run finished", response);
    }

    @PostMapping("/validate")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowValidationResponse> validateWorkflow(@RequestBody ValidateWorkflowDefinitionRequest request) {
        log.info("API POST /api/v1/workflow/simulator/validate");
        WorkflowValidationResponse response = workflowDefinitionService.validateDefinition(request);
        return ApiResponse.success(response);
    }
}
