package com.ecommerce.platform.workflow.engine;

import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.dto.request.CancelInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.ExecuteActionRequest;
import com.ecommerce.platform.workflow.dto.request.ResumeWorkflowInstanceRequest;
import com.ecommerce.platform.workflow.dto.request.RetryTaskRequest;
import com.ecommerce.platform.workflow.dto.request.SaveInstanceDraftRequest;
import com.ecommerce.platform.workflow.dto.request.StartWorkflowInstanceRequest;

import java.util.Map;

public interface WorkflowEngine {
    WorkflowInstance start(WorkflowDefinition definition, StartWorkflowInstanceRequest request);
    WorkflowInstance resume(WorkflowInstance instance, ResumeWorkflowInstanceRequest request);
    WorkflowInstance executeAction(WorkflowInstance instance, WorkflowDefinition definition, ExecuteActionRequest request);
    WorkflowInstance saveDraft(WorkflowInstance instance, SaveInstanceDraftRequest request);
    WorkflowInstance retryTask(WorkflowInstance instance, WorkflowDefinition definition, RetryTaskRequest request);
    WorkflowInstance cancel(WorkflowInstance instance, CancelInstanceRequest request);
    Map<String, Object> getAccumulatedData(Long instanceId);
}
