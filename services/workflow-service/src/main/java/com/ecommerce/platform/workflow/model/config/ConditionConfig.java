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
public class ConditionConfig {
    private String conditionType; // EXPRESSION, EQUALS, NOT_EQUALS, GREATER_THAN, LESS_THAN, CONTAINS, ALWAYS_TRUE
    private String field;         // Field path in state data (e.g. "kycStatus", "riskScore")
    private String operator;      // ==, !=, >, <, >=, <=, contains
    private Object value;         // Expected comparison value
    private String expression;    // Spring EL expression (e.g. "#data['riskScore'] < 50")
}
