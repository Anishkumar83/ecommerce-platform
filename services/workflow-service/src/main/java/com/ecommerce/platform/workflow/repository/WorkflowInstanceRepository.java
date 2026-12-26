package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceSearchRequest;

import java.util.Map;
import java.util.Optional;

public interface WorkflowInstanceRepository {
    WorkflowInstance save(WorkflowInstance instance);
    int update(WorkflowInstance instance);
    Optional<WorkflowInstance> findById(Long id);
    Optional<WorkflowInstance> findByReferenceId(String referenceId);
    Optional<WorkflowInstance> findByBusinessReferenceIdAndWorkflowCode(String businessReferenceId, String workflowCode);
    Optional<WorkflowInstance> findActiveByBusinessReferenceIdAndWorkflowCode(String businessReferenceId, String workflowCode);
    PageResult<WorkflowInstance> search(WorkflowInstanceSearchRequest request);
    long countTotal();
    /** One entry per day for the last 30 days, oldest first. */
    java.util.List<com.ecommerce.platform.workflow.dto.response.DailyRunCount> getDailyRuns();
    long countByStatusCode(String statusCode);
    long countByWorkflowCode(String workflowCode);
    Map<String, Long> getStatusDistribution();
    Map<String, Long> getWorkflowDistribution();
}
