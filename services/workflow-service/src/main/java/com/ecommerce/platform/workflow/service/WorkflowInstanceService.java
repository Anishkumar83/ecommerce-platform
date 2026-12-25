package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.workflow.dto.request.CancelInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ExecuteActionRequest;
import com.ecommerce.platform.workflow.dto.request.FindActiveWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ResumeWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.RetryTaskRequest;
import com.ecommerce.platform.workflow.dto.request.SaveInstanceDraftRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceSearchRequest;
import com.ecommerce.platform.workflow.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceSummaryResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowStatsResponse;

public interface WorkflowInstanceService {
    WorkflowInstanceResponse startInstance(StartWorkflowInstanceRequest request);
    WorkflowInstanceResponse resumeInstance(ResumeWorkflowInstanceRequest request);
    WorkflowInstanceResponse findActiveInstance(FindActiveWorkflowInstanceRequest request);
    WorkflowInstanceResponse executeAction(ExecuteActionRequest request);
    WorkflowInstanceResponse saveDraft(SaveInstanceDraftRequest request);
    WorkflowInstanceResponse getInstance(WorkflowInstanceDetailRequest request);
    PageDto<WorkflowInstanceSummaryResponse> searchInstances(WorkflowInstanceSearchRequest request);
    WorkflowInstanceResponse retryTask(RetryTaskRequest request);
    WorkflowInstanceResponse cancelInstance(CancelInstanceRequest request);
    WorkflowStatsResponse getInstanceStats();
}
