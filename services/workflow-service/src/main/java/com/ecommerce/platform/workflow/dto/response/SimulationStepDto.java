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
public class SimulationStepDto {
    private int stepNumber;
    private String fromState;
    private String actionCode;
    private String toState;
    private String stateType;
    private boolean transitionMatched;
    private String matchedCondition;
    private Map<String, Object> inputData;
    private Map<String, Object> outputData;
    private String logMessage;
}
