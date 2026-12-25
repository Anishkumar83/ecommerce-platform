package com.ecommerce.platform.data.resolver;

import com.ecommerce.platform.data.api.ExecutionOptions;

/**
 * Generic handler SPI contract for database operations.
 *
 * @param <REQ> Request model type
 * @param <RES> Execution result model type
 */
public interface JdbcOperationHandler<REQ, RES> {

    /**
     * Determines whether this handler can process the given operation type.
     */
    boolean supports(OperationType operationType);

    /**
     * Executes the given request under the specified execution options.
     */
    RES execute(REQ request, ExecutionOptions options);

    /**
     * The primary operation type this handler handles.
     */
    OperationType getOperationType();
}
