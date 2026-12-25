package com.ecommerce.platform.workflow.engine.executor;

import com.ecommerce.platform.workflow.dto.response.TaskExecutionResult;
import com.ecommerce.platform.workflow.model.config.ExecutionConfig;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@NoArgsConstructor
public class NotificationTaskExecutor implements WorkflowTaskExecutor {

    @Override
    public boolean supports(String handlerType) {
        return "NOTIFICATION".equalsIgnoreCase(handlerType) || "EMAIL".equalsIgnoreCase(handlerType) || "SMS".equalsIgnoreCase(handlerType);
    }

    @Override
    public TaskExecutionResult execute(ExecutionConfig config, Map<String, Object> instanceData, String correlationId) {
        long startTime = System.currentTimeMillis();
        log.info("Dispatching notification task [operation={}, correlationId={}]", config.getEndpoint(), correlationId);
        
        // Mock notification delivery
        Map<String, Object> response = new HashMap<>();
        response.put("notified", true);
        response.put("channel", config.getHandlerType());
        response.put("timestamp", System.currentTimeMillis());

        long duration = System.currentTimeMillis() - startTime;
        return TaskExecutionResult.success(response, duration);
    }
}
