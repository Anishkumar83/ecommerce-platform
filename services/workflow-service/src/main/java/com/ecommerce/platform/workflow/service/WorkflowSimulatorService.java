package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.workflow.dto.request.SimulateWorkflowRequest;
import com.ecommerce.platform.workflow.dto.response.WorkflowSimulationResponse;

public interface WorkflowSimulatorService {
    WorkflowSimulationResponse simulate(SimulateWorkflowRequest request);
}
