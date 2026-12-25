package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.workflow.domain.WorkflowInstanceData;

import java.util.List;
import java.util.Optional;

public interface WorkflowInstanceDataRepository {
    WorkflowInstanceData upsert(WorkflowInstanceData data);
    Optional<WorkflowInstanceData> findById(Long id);
    Optional<WorkflowInstanceData> findByReferenceId(String referenceId);
    Optional<WorkflowInstanceData> findByInstanceIdAndStateCode(Long workflowInstanceId, String stateCode);
    List<WorkflowInstanceData> findAllByInstanceId(Long workflowInstanceId);
}
