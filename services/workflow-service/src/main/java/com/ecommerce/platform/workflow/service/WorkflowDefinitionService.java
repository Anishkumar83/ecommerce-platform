package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.workflow.dto.request.CreateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.CreateWorkflowVersionRequest;
import com.ecommerce.platform.workflow.dto.request.PublishWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.RetireWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.SaveWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.UpdateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.ValidateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionSearchRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionVersionsRequest;
import com.ecommerce.platform.workflow.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionSummaryResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;

import java.util.List;
import java.util.Map;

public interface WorkflowDefinitionService {
    WorkflowDefinitionResponse createDefinition(CreateWorkflowDefinitionRequest request);
    WorkflowDefinitionResponse updateDefinition(UpdateWorkflowDefinitionRequest request);
    WorkflowDefinitionResponse saveDefinition(SaveWorkflowDefinitionRequest request);
    WorkflowDefinitionResponse publishDefinition(PublishWorkflowDefinitionRequest request);
    WorkflowDefinitionResponse retireDefinition(RetireWorkflowDefinitionRequest request);
    WorkflowDefinitionResponse createVersion(CreateWorkflowVersionRequest request);
    List<WorkflowDefinitionSummaryResponse> getVersions(WorkflowDefinitionVersionsRequest request);
    WorkflowValidationResponse validateDefinition(ValidateWorkflowDefinitionRequest request);
    WorkflowDefinitionResponse getDefinition(WorkflowDefinitionDetailRequest request);
    PageDto<WorkflowDefinitionSummaryResponse> searchDefinitions(WorkflowDefinitionSearchRequest request);
    Map<String, Object> getDefinitionStats();
}
