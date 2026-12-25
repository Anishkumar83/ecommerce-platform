package com.ecommerce.platform.workflow.model.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkflowConfig {
    private String workflowCode;
    private String workflowName;
    private Long version;
    private String initialState;
    private String description;
    
    @Builder.Default
    private List<StateConfig> states = new ArrayList<>();
    
    @Builder.Default
    private List<ValidationRuleConfig> globalValidations = new ArrayList<>();

    @Builder.Default
    private Map<String, Object> variables = new HashMap<>();
    
    @Builder.Default
    private Map<String, Object> metadata = new HashMap<>();

    public Optional<StateConfig> getState(String stateCode) {
        if (stateCode == null || states == null) return Optional.empty();
        return states.stream()
                .filter(s -> stateCode.equalsIgnoreCase(s.getStateCode()))
                .findFirst();
    }
}
