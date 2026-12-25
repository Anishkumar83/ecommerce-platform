package com.ecommerce.platform.data.observability;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Composite listener that delegates lifecycle events to all registered listeners.
 * Guarantees that listener failures do not break the executing transaction.
 */
public final class CompositeDataAccessListener implements DataAccessListener {

    private static final Logger log = LoggerFactory.getLogger(CompositeDataAccessListener.class);
    private final List<DataAccessListener> listeners;

    public CompositeDataAccessListener(List<DataAccessListener> listeners) {
        this.listeners = listeners != null ? Collections.unmodifiableList(new ArrayList<>(listeners)) : Collections.emptyList();
    }

    @Override
    public void beforeExecute(ExecutionContext context) {
        for (DataAccessListener listener : listeners) {
            try {
                listener.beforeExecute(context);
            } catch (Throwable t) {
                log.warn("DataAccessListener {} beforeExecute failed: {}", listener.getClass().getName(), t.getMessage());
            }
        }
    }

    @Override
    public void afterExecute(ExecutionContext context, ExecutionResult result) {
        for (DataAccessListener listener : listeners) {
            try {
                listener.afterExecute(context, result);
            } catch (Throwable t) {
                log.warn("DataAccessListener {} afterExecute failed: {}", listener.getClass().getName(), t.getMessage());
            }
        }
    }

    @Override
    public void onError(ExecutionContext context, Throwable throwable) {
        for (DataAccessListener listener : listeners) {
            try {
                listener.onError(context, throwable);
            } catch (Throwable t) {
                log.warn("DataAccessListener {} onError failed: {}", listener.getClass().getName(), t.getMessage());
            }
        }
    }

    @Override
    public void onRetry(ExecutionContext context, int attempt, Throwable lastError) {
        for (DataAccessListener listener : listeners) {
            try {
                listener.onRetry(context, attempt, lastError);
            } catch (Throwable t) {
                log.warn("DataAccessListener {} onRetry failed: {}", listener.getClass().getName(), t.getMessage());
            }
        }
    }

    public List<DataAccessListener> getListeners() {
        return listeners;
    }
}
