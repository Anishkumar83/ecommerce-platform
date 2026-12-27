package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.web.security.Caller;
import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.workflow.dto.request.CancelInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ExecuteActionRequest;
import com.ecommerce.platform.workflow.dto.request.FindActiveWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ResumeWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.RetryTaskRequest;
import com.ecommerce.platform.workflow.dto.request.SaveInstanceDraftRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceSearchRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceSummaryResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowStatsResponse;
import com.ecommerce.platform.workflow.service.WorkflowInstanceService;
import jakarta.validation.Valid;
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
@RequestMapping("/api/v1/workflow/instances")
public class WorkflowInstanceController {

    private WorkflowInstanceService workflowInstanceService;

    @PostMapping("/start")
    @RequiresPermission("WORKFLOW_EXECUTE")
    public ApiResponse<WorkflowInstanceResponse> startInstance(@Valid @RequestBody StartWorkflowInstanceRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /api/v1/workflow/instances/start [workflowCode={}, businessRef={}]",
                request.getWorkflowCode(), request.getBusinessReferenceId());
        WorkflowInstanceResponse response = workflowInstanceService.startInstance(request);
        String code = Boolean.TRUE.equals(response.getCreated()) ? "WORKFLOW_STARTED" : "WORKFLOW_REUSED";
        String message = Boolean.TRUE.equals(response.getCreated()) ? "Workflow instance started successfully" : "Existing active workflow instance returned";
        return ApiResponse.success(code, message, response);
    }

    @PostMapping("/resume")
    @RequiresPermission("WORKFLOW_EXECUTE")
    public ApiResponse<WorkflowInstanceResponse> resumeInstance(@Valid @RequestBody ResumeWorkflowInstanceRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /api/v1/workflow/instances/resume [refId={}, businessRef={}]",
                request.getInstanceReferenceId(), request.getBusinessReferenceId());
        WorkflowInstanceResponse response = workflowInstanceService.resumeInstance(request);
        return ApiResponse.success("WORKFLOW_RESUMED", "Workflow instance resumed successfully", response);
    }

    @PostMapping("/find-active")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowInstanceResponse> findActiveInstance(@Valid @RequestBody FindActiveWorkflowInstanceRequest request) {
        log.info("API POST /api/v1/workflow/instances/find-active [workflowCode={}, businessRef={}]",
                request.getWorkflowCode(), request.getBusinessReferenceId());
        WorkflowInstanceResponse response = workflowInstanceService.findActiveInstance(request);
        return ApiResponse.success(response);
    }

    @PostMapping("/execute-action")
    @RequiresPermission("WORKFLOW_EXECUTE")
    public ApiResponse<WorkflowInstanceResponse> executeAction(@Valid @RequestBody ExecuteActionRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /api/v1/workflow/instances/execute-action [refId={}, action={}]",
                request.getInstanceReferenceId(), request.getActionCode());
        WorkflowInstanceResponse response = workflowInstanceService.executeAction(request);
        return ApiResponse.success("ACTION_EXECUTED", "Workflow action executed successfully", response);
    }

    @PostMapping("/save-draft")
    @RequiresPermission("WORKFLOW_EXECUTE")
    public ApiResponse<WorkflowInstanceResponse> saveDraft(@Valid @RequestBody SaveInstanceDraftRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /api/v1/workflow/instances/save-draft [refId={}]", request.getInstanceReferenceId());
        WorkflowInstanceResponse response = workflowInstanceService.saveDraft(request);
        return ApiResponse.success("DRAFT_SAVED", "Workflow instance progress saved", response);
    }

    @PostMapping("/get")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowInstanceResponse> getInstance(@RequestBody WorkflowInstanceDetailRequest request) {
        log.info("API POST /api/v1/workflow/instances/get [refId={}, businessRef={}]",
                request.getReferenceId(), request.getBusinessReferenceId());
        WorkflowInstanceResponse response = workflowInstanceService.getInstance(request);
        return ApiResponse.success(response);
    }

    @PostMapping("/search")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<PageDto<WorkflowInstanceSummaryResponse>> searchInstances(@RequestBody WorkflowInstanceSearchRequest request) {
        log.info("API POST /api/v1/workflow/instances/search [page={}, size={}]", request.getPage(), request.getSize());
        PageDto<WorkflowInstanceSummaryResponse> response = workflowInstanceService.searchInstances(request);
        return ApiResponse.success(response);
    }

    @PostMapping("/retry")
    @RequiresPermission("WORKFLOW_EXECUTE")
    public ApiResponse<WorkflowInstanceResponse> retryTask(@Valid @RequestBody RetryTaskRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /api/v1/workflow/instances/retry [refId={}]", request.getInstanceReferenceId());
        WorkflowInstanceResponse response = workflowInstanceService.retryTask(request);
        return ApiResponse.success("TASK_RETRIED", "Workflow task retry triggered", response);
    }

    @PostMapping("/cancel")
    @RequiresPermission("WORKFLOW_EXECUTE")
    public ApiResponse<WorkflowInstanceResponse> cancelInstance(@Valid @RequestBody CancelInstanceRequest request) {
        request.setActor(Caller.subjectOr(request.getActor()));
        log.info("API POST /api/v1/workflow/instances/cancel [refId={}]", request.getInstanceReferenceId());
        WorkflowInstanceResponse response = workflowInstanceService.cancelInstance(request);
        return ApiResponse.success("WORKFLOW_CANCELLED", "Workflow instance cancelled", response);
    }

    @PostMapping("/stats")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowStatsResponse> getStats() {
        log.info("API POST /api/v1/workflow/instances/stats");
        return ApiResponse.success(workflowInstanceService.getInstanceStats());
    }
}
