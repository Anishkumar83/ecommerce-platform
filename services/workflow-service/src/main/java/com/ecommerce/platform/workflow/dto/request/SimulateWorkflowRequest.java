package com.ecommerce.platform.workflow.dto.request;

import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SimulateWorkflowRequest {
    private String workflowDefinitionReferenceId;
    private String workflowCode;
    private WorkflowConfig configuration; // Optional inline configuration to test before saving
    private Map<String, Object> initialData;
    private List<SimulationActionStep> actionSequence;
    
    @Builder.Default
    private boolean autoRunSystemTasks = true;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SimulationActionStep {
        private String actionCode;
        private Map<String, Object> stepData;
    }
}
