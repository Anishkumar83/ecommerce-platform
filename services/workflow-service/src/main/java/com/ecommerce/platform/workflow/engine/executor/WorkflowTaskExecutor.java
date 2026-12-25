package com.ecommerce.platform.workflow.engine.executor;

import com.ecommerce.platform.workflow.dto.response.TaskExecutionResult;
import com.ecommerce.platform.workflow.model.config.ExecutionConfig;

import java.util.Map;

public interface WorkflowTaskExecutor {
    TaskExecutionResult execute(ExecutionConfig config, Map<String, Object> instanceData, String correlationId);

    default TaskExecutionResult execute(ExecutionConfig config, Map<String, Object> instanceData, String correlationId, String idempotencyKey) {
        return execute(config, instanceData, correlationId);
    }

    boolean supports(String handlerType);
}
