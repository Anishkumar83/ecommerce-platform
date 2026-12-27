package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.web.security.Caller;
import com.ecommerce.platform.web.security.RequiresPermission;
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
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionSummaryResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.service.WorkflowDefinitionService;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@Slf4j
@Setter
@NoArgsConstructor
@RestController
@RequestMapping({"/api/v1/workflow/definition", "/api/v1/workflow/definitions"})
public class WorkflowDefinitionController {

    private WorkflowDefinitionService workflowDefinitionService;

    @PostMapping("/save")
    @RequiresPermission("WORKFLOW_WRITE")
    public ApiResponse<WorkflowDefinitionResponse> saveDefinition(@Valid @RequestBody SaveWorkflowDefinitionRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /save [code='{}', refId='{}']", request.getWorkflowCode(), request.getReferenceId());
        WorkflowDefinitionResponse response = workflowDefinitionService.saveDefinition(request);
        return ApiResponse.success("DEFINITION_SAVED", "Workflow definition saved successfully", response);
    }

    @PostMapping("/create")
    @RequiresPermission("WORKFLOW_WRITE")
    public ApiResponse<WorkflowDefinitionResponse> createDefinition(@Valid @RequestBody CreateWorkflowDefinitionRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /create [code='{}']", request.getWorkflowCode());
        WorkflowDefinitionResponse response = workflowDefinitionService.createDefinition(request);
        return ApiResponse.success("DEFINITION_CREATED", "Workflow definition created successfully", response);
    }

    @PostMapping("/update")
    @RequiresPermission("WORKFLOW_WRITE")
    public ApiResponse<WorkflowDefinitionResponse> updateDefinition(@Valid @RequestBody UpdateWorkflowDefinitionRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /update [refId='{}']", request.getReferenceId());
        WorkflowDefinitionResponse response = workflowDefinitionService.updateDefinition(request);
        return ApiResponse.success("DEFINITION_UPDATED", "Workflow definition updated successfully", response);
    }

    @PostMapping("/publish")
    @RequiresPermission("WORKFLOW_WRITE")
    public ApiResponse<WorkflowDefinitionResponse> publishDefinition(@Valid @RequestBody PublishWorkflowDefinitionRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /publish [refId='{}']", request.getReferenceId());
        WorkflowDefinitionResponse response = workflowDefinitionService.publishDefinition(request);
        return ApiResponse.success("DEFINITION_PUBLISHED", "Workflow definition published and active", response);
    }

    @PostMapping({"/retire", "/delete", "/inactivate"})
    @RequiresPermission("WORKFLOW_WRITE")
    public ApiResponse<WorkflowDefinitionResponse> retireDefinition(@RequestBody RetireWorkflowDefinitionRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /retire [refId='{}', code='{}', ver={}]", request.getReferenceId(), request.getWorkflowCode(), request.getVersion());
        WorkflowDefinitionResponse response = workflowDefinitionService.retireDefinition(request);
        return ApiResponse.success("DEFINITION_RETIRED", "Workflow definition retired successfully", response);
    }

    @PostMapping("/create-version")
    @RequiresPermission("WORKFLOW_WRITE")
    public ApiResponse<WorkflowDefinitionResponse> createVersion(@Valid @RequestBody CreateWorkflowVersionRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /create-version [code='{}', baseRefId='{}']", request.getWorkflowCode(), request.getReferenceId());
        WorkflowDefinitionResponse response = workflowDefinitionService.createVersion(request);
        return ApiResponse.success("VERSION_CREATED", "New workflow version draft created successfully", response);
    }

    @PostMapping("/versions")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<List<WorkflowDefinitionSummaryResponse>> getVersions(@Valid @RequestBody WorkflowDefinitionVersionsRequest request) {
        log.info("API POST /versions [code='{}']", request.getWorkflowCode());
        List<WorkflowDefinitionSummaryResponse> response = workflowDefinitionService.getVersions(request);
        return ApiResponse.success("VERSIONS_RETRIEVED", "Workflow versions retrieved successfully", response);
    }

    @PostMapping("/validate")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowValidationResponse> validateDefinition(@RequestBody ValidateWorkflowDefinitionRequest request) {
        log.info("API POST /validate");
        WorkflowValidationResponse response = workflowDefinitionService.validateDefinition(request);
        return ApiResponse.success("DEFINITION_VALIDATED", "Workflow definition validated", response);
    }

    @PostMapping({"/detail", "/get"})
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowDefinitionResponse> getDefinition(@RequestBody WorkflowDefinitionDetailRequest request) {
        log.info("API POST /detail [refId='{}', code='{}', ver={}]", request.getReferenceId(), request.getWorkflowCode(), request.getVersion());
        WorkflowDefinitionResponse response = workflowDefinitionService.getDefinition(request);
        return ApiResponse.success(response);
    }

    @PostMapping("/search")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<PageDto<WorkflowDefinitionSummaryResponse>> searchDefinitions(@RequestBody WorkflowDefinitionSearchRequest request) {
        log.info("API POST /search [page={}, size={}]", request.getPage(), request.getSize());
        PageDto<WorkflowDefinitionSummaryResponse> response = workflowDefinitionService.searchDefinitions(request);
        return ApiResponse.success(response);
    }

    @PostMapping("/stats")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<Map<String, Object>> getStats() {
        log.info("API POST /stats");
        return ApiResponse.success(workflowDefinitionService.getDefinitionStats());
    }
}
