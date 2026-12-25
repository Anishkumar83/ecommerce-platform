package com.ecommerce.platform.data.observability;

import com.ecommerce.platform.data.exception.PlatformDataAccessException;
import lombok.extern.slf4j.Slf4j;

/**
 * Standard production logger for database access operations.
 * Emits structured, parameterized logs and never logs raw parameter values or credentials.
 */
@Slf4j
public class LoggingDataAccessListener implements DataAccessListener {

    private final boolean logSql;

    public LoggingDataAccessListener(boolean logSql) {
        this.logSql = logSql;
    }

    @Override
    public void beforeExecute(ExecutionContext context) {
        if (log.isDebugEnabled()) {
            if (logSql && context.getSql() != null) {
                log.debug("Data access operation starting. operation={}, executionId={}, correlationId={}, sql={}",
                        context.getOperation(),
                        context.getExecutionId(),
                        context.getCorrelationId(),
                        PlatformDataAccessException.sanitize(context.getSql()));
            } else {
                log.debug("Data access operation starting. operation={}, executionId={}, correlationId={}",
                        context.getOperation(),
                        context.getExecutionId(),
                        context.getCorrelationId());
            }
        }
    }

    @Override
    public void afterExecute(ExecutionContext context, ExecutionResult result) {
        long durationMs = result.duration().toMillis();
        if (durationMs > 1000) {
            log.warn("SLOW QUERY detected. operation={}, executionId={}, correlationId={}, durationMs={}, affectedRows={}, resultSize={}",
                    context.getOperation(),
                    context.getExecutionId(),
                    context.getCorrelationId(),
                    durationMs,
                    result.affectedRows(),
                    result.resultSize());
        } else if (log.isInfoEnabled()) {
            log.info("Data access operation completed. operation={}, executionId={}, correlationId={}, durationMs={}, affectedRows={}",
                    context.getOperation(),
                    context.getExecutionId(),
                    context.getCorrelationId(),
                    durationMs,
                    result.affectedRows());
        }
    }

    @Override
    public void onError(ExecutionContext context, Throwable throwable) {
        log.error("Data access operation failed. operation={}, executionId={}, correlationId={}, durationMs={}, error={}",
                context.getOperation(),
                context.getExecutionId(),
                context.getCorrelationId(),
                context.getDurationMs(),
                throwable.getMessage());
    }

    @Override
    public void onRetry(ExecutionContext context, int attempt, Throwable lastError) {
        log.warn("Retrying data access operation. operation={}, executionId={}, correlationId={}, attempt={}, error={}",
                context.getOperation(),
                context.getExecutionId(),
                context.getCorrelationId(),
                attempt,
                lastError.getMessage());
    }
}
