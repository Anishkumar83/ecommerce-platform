package com.ecommerce.platform.data.resolver;

import com.ecommerce.platform.data.api.BatchRequest;
import com.ecommerce.platform.data.api.BatchResult;
import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.jdbc.batch.JdbcBatchExecutor;

import java.util.Objects;

/**
 * Standard operation handler for BATCH requests.
 */
public class BatchOperationHandler implements JdbcOperationHandler<BatchRequest, BatchResult> {

    private final JdbcBatchExecutor batchExecutor;

    public BatchOperationHandler(JdbcBatchExecutor batchExecutor) {
        this.batchExecutor = Objects.requireNonNull(batchExecutor, "JdbcBatchExecutor must not be null");
    }

    @Override
    public boolean supports(OperationType operationType) {
        return operationType != null && OperationType.BATCH.name().equalsIgnoreCase(operationType.name());
    }

    @Override
    public BatchResult execute(BatchRequest request, ExecutionOptions options) {
        BatchRequest effective = options != null && options != ExecutionOptions.DEFAULT ?
                BatchRequest.builder()
                        .sql(request.getSql())
                        .namedParameterSets(request.isNamedParameters() ? request.getNamedParameterSets() : null)
                        .positionalParameterSets(!request.isNamedParameters() ? request.getPositionalParameterSets() : null)
                        .batchSize(request.getBatchSize())
                        .options(options)
                        .build() : request;
        return batchExecutor.executeBatch(effective);
    }

    @Override
    public OperationType getOperationType() {
        return OperationType.BATCH;
    }
}
