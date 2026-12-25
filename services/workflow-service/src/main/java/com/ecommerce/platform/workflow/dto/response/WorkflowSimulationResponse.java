package com.ecommerce.platform.workflow.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkflowSimulationResponse {
    private boolean completed;
    private String finalState;
    private String finalStatus;
    
    @Builder.Default
    private List<String> path = new ArrayList<>();
    
    @Builder.Default
    private List<SimulationStepDto> steps = new ArrayList<>();
    
    @Builder.Default
    private Map<String, Object> accumulatedData = new HashMap<>();
    
    @Builder.Default
    private List<String> executionLogs = new ArrayList<>();
    
    @Builder.Default
    private List<String> errors = new ArrayList<>();
}
