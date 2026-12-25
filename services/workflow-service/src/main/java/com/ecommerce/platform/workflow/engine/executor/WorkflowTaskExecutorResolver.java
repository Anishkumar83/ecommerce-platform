package com.ecommerce.platform.workflow.engine.executor;

import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Slf4j
@Setter
@NoArgsConstructor
public class WorkflowTaskExecutorResolver {

    private List<WorkflowTaskExecutor> executors = new ArrayList<>();

    public Optional<WorkflowTaskExecutor> resolve(String handlerType) {
        if (executors == null) return Optional.empty();
        return executors.stream()
                .filter(e -> e.supports(handlerType))
                .findFirst();
    }
}
