package com.ecommerce.platform.workflow.engine;

import com.ecommerce.platform.workflow.model.config.ConditionConfig;
import lombok.extern.slf4j.Slf4j;
import org.springframework.expression.EvaluationContext;
import org.springframework.expression.Expression;
import org.springframework.expression.ExpressionParser;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.support.StandardEvaluationContext;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@Slf4j
@Component
public class ConditionEvaluator {

    private final ExpressionParser parser = new SpelExpressionParser();

    /**
     * Evaluates a condition against accumulated instance data and current context.
     * Returns true if condition is null, ALWAYS_TRUE, or evaluated expression returns true.
     */
    public boolean evaluate(ConditionConfig condition, Map<String, Object> data, String actionCode) {
        if (condition == null) {
            return true;
        }

        String type = condition.getConditionType() != null ? condition.getConditionType().toUpperCase() : "ALWAYS_TRUE";

        if ("ALWAYS_TRUE".equals(type)) {
            return true;
        }

        Map<String, Object> contextData = data != null ? data : new HashMap<>();

        if ("EXPRESSION".equals(type) || (condition.getExpression() != null && !condition.getExpression().isBlank())) {
            return evaluateSpelExpression(condition.getExpression(), contextData, actionCode);
        }

        return evaluateOperatorCondition(condition, contextData);
    }

    private boolean evaluateSpelExpression(String exprString, Map<String, Object> data, String actionCode) {
        try {
            EvaluationContext context = new StandardEvaluationContext();
            context.setVariable("data", data);
            context.setVariable("action", actionCode);

            // Also put root data entries into context directly for convenient #field syntax
            data.forEach(context::setVariable);

            Expression expression = parser.parseExpression(exprString);
            Boolean result = expression.getValue(context, Boolean.class);
            log.debug("Evaluated SpEL expression '{}' -> {}", exprString, result);
            return Boolean.TRUE.equals(result);
        } catch (Exception e) {
            log.warn("SpEL expression evaluation failed for '{}': {}", exprString, e.getMessage());
            return false;
        }
    }

    private boolean evaluateOperatorCondition(ConditionConfig condition, Map<String, Object> data) {
        String field = condition.getField();
        if (field == null || !data.containsKey(field)) {
            return false;
        }

        Object actualVal = data.get(field);
        Object targetVal = condition.getValue();
        String op = condition.getOperator() != null ? condition.getOperator().trim() : "==";

        if ("==".equals(op) || "EQUALS".equalsIgnoreCase(op)) {
            return Objects.equals(String.valueOf(actualVal), String.valueOf(targetVal));
        }
        if ("!=".equals(op) || "NOT_EQUALS".equalsIgnoreCase(op)) {
            return !Objects.equals(String.valueOf(actualVal), String.valueOf(targetVal));
        }

        if (actualVal instanceof Number && targetVal instanceof Number) {
            double actualNum = ((Number) actualVal).doubleValue();
            double targetNum = ((Number) targetVal).doubleValue();
            switch (op) {
                case ">":
                    return actualNum > targetNum;
                case ">=":
                    return actualNum >= targetNum;
                case "<":
                    return actualNum < targetNum;
                case "<=":
                    return actualNum <= targetNum;
            }
        }

        if ("CONTAINS".equalsIgnoreCase(op) && actualVal != null && targetVal != null) {
            return actualVal.toString().contains(targetVal.toString());
        }

        return false;
    }
}
