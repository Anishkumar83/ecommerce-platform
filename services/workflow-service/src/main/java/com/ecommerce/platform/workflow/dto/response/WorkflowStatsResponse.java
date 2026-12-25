package com.ecommerce.platform.workflow.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkflowStatsResponse {
    private long totalDefinitions;
    private long activeDefinitions;
    private long draftDefinitions;
    private long publishedDefinitions;
    
    private long totalInstances;
    private long inProgressInstances;
    private long completedInstances;
    private long failedInstances;
    private long pausedInstances;
    
    private Map<String, Long> statusDistribution;
    private Map<String, Long> workflowDistribution;
}
