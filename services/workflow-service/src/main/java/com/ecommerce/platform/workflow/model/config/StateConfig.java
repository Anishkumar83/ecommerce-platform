package com.ecommerce.platform.workflow.model.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StateConfig {
    private String stateCode;
    private String stateName;
    private String stateType; // INITIAL, INPUT, SYSTEM_TASK, DECISION, HUMAN_REVIEW, WAIT, FORK, JOIN, TERMINAL_SUCCESS, TERMINAL_REJECT
    private String description;
    private String category;
    private String assigneeRole;
    private StateLayoutConfig layout;
    
    @Builder.Default
    private List<FieldConfig> fields = new ArrayList<>();
    
    @Builder.Default
    private List<ActionConfig> actions = new ArrayList<>();
    
    @Builder.Default
    private List<TransitionConfig> transitions = new ArrayList<>();
    
    private ExecutionConfig execution;
    private RetryPolicyConfig retryPolicy;
    private FailurePolicyConfig failurePolicy;
    private TimerConfig timerConfig;

    private String joinStrategy; // ALL, ANY, N_OF_M
    private Integer joinThreshold;

    @Builder.Default
    private List<String> forkBranches = new ArrayList<>();
    
    @Builder.Default
    private List<ValidationRuleConfig> validationRules = new ArrayList<>();
}
