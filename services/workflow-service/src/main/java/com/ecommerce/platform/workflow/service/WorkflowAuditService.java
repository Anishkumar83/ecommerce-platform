package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.workflow.dto.request.WorkflowAuditDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditSearchRequest;
import com.ecommerce.platform.workflow.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowInstanceAuditResponse;

public interface WorkflowAuditService {
    PageDto<WorkflowInstanceAuditResponse> searchAudits(WorkflowAuditSearchRequest request);
    WorkflowInstanceAuditResponse getAudit(WorkflowAuditDetailRequest request);
}
