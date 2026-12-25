package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionSearchRequest;

import java.util.Optional;

public interface WorkflowDefinitionRepository {
    WorkflowDefinition save(WorkflowDefinition definition);
    int update(WorkflowDefinition definition);
    Optional<WorkflowDefinition> findById(Long id);
    Optional<WorkflowDefinition> findByReferenceId(String referenceId);
    Optional<WorkflowDefinition> findByWorkflowCodeAndVersion(String workflowCode, Long version);
    Optional<WorkflowDefinition> findLatestActiveByWorkflowCode(String workflowCode);
    PageResult<WorkflowDefinition> search(WorkflowDefinitionSearchRequest request);
    long countTotal();
    long countByStatusCode(String statusCode);
    long countByActiveCode(String activeCode);
    Optional<Long> findMaxVersionByWorkflowCode(String workflowCode);
    java.util.List<WorkflowDefinition> findVersionsByWorkflowCode(String workflowCode);
    Optional<WorkflowDefinition> findDraftByWorkflowCode(String workflowCode);
}
