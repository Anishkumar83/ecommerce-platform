package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditSearchRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceAuditResponse;
import com.ecommerce.platform.workflow.service.WorkflowAuditService;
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
@RequestMapping("/api/v1/workflow/audits")
public class WorkflowAuditController {

    private WorkflowAuditService workflowAuditService;

    @PostMapping("/search")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<PageDto<WorkflowInstanceAuditResponse>> searchAudits(@RequestBody WorkflowAuditSearchRequest request) {
        log.info("API POST /api/v1/workflow/audits/search [instanceId={}, state={}]",
                request.getWorkflowInstanceId(), request.getStateCode());
        PageDto<WorkflowInstanceAuditResponse> response = workflowAuditService.searchAudits(request);
        return ApiResponse.success(response);
    }

    @PostMapping("/get")
    @RequiresPermission("WORKFLOW_READ")
    public ApiResponse<WorkflowInstanceAuditResponse> getAudit(@RequestBody WorkflowAuditDetailRequest request) {
        log.info("API POST /api/v1/workflow/audits/get [refId={}]", request.getReferenceId());
        WorkflowInstanceAuditResponse response = workflowAuditService.getAudit(request);
        return ApiResponse.success(response);
    }
}
