package com.ecommerce.platform.workflow.model.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TransitionConfig {
    private String transitionCode;
    private String fromState;
    private String toState;
    private String actionCode; // Matches ActionConfig.actionCode, or "*" for automatic/system transitions
    private ConditionConfig condition;
    private int priority;
    private String description;
}
