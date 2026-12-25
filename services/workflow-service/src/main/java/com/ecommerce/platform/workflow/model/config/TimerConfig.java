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
public class TimerConfig {
    private Long delaySeconds;
    private String cronExpression;
    private String timeoutAction;
    private String timeoutTargetState;
}
