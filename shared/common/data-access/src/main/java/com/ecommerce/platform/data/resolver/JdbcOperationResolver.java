package com.ecommerce.platform.data.resolver;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.exception.DataAccessConfigurationException;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Resolver for locating and dispatching database operations to extensible handlers.
 * Eliminates giant if-else/switch blocks and allows consuming services to introduce
 * custom operation handlers via Spring beans or direct registration.
 */
public class JdbcOperationResolver {

    private final List<JdbcOperationHandler<?, ?>> handlers = new CopyOnWriteArrayList<>();

    public JdbcOperationResolver(List<JdbcOperationHandler<?, ?>> initialHandlers) {
        if (initialHandlers != null) {
            this.handlers.addAll(initialHandlers);
        }
    }

    public void registerHandler(JdbcOperationHandler<?, ?> handler) {
        Objects.requireNonNull(handler, "Handler must not be null");
        this.handlers.add(0, handler); // Prepend to allow overrides
    }

    @SuppressWarnings("unchecked")
    public <REQ, RES> JdbcOperationHandler<REQ, RES> resolve(OperationType operationType) {
        Objects.requireNonNull(operationType, "OperationType must not be null");
        for (JdbcOperationHandler<?, ?> handler : handlers) {
            if (handler.supports(operationType)) {
                return (JdbcOperationHandler<REQ, RES>) handler;
            }
        }
        throw new DataAccessConfigurationException("No registered handler supports operation: " + operationType.name());
    }

    public <REQ, RES> RES execute(OperationType operationType, REQ request, ExecutionOptions options) {
        JdbcOperationHandler<REQ, RES> handler = resolve(operationType);
        return handler.execute(request, options != null ? options : ExecutionOptions.DEFAULT);
    }

    public List<JdbcOperationHandler<?, ?>> getRegisteredHandlers() {
        return new ArrayList<>(handlers);
    }
}
