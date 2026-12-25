package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceAudit;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditSearchRequest;

import java.util.List;
import java.util.Optional;

public interface WorkflowInstanceAuditRepository {
    WorkflowInstanceAudit save(WorkflowInstanceAudit audit);
    Optional<WorkflowInstanceAudit> findById(Long id);
    Optional<WorkflowInstanceAudit> findByReferenceId(String referenceId);
    List<WorkflowInstanceAudit> findRecentByInstanceId(Long workflowInstanceId, int limit);
    PageResult<WorkflowInstanceAudit> search(WorkflowAuditSearchRequest request);
}
