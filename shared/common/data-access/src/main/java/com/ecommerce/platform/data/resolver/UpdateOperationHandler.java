package com.ecommerce.platform.data.resolver;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.api.UpdateRequest;
import com.ecommerce.platform.data.api.UpdateResult;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;

import java.util.Objects;

/**
 * Standard operation handler for UPDATE / INSERT / DELETE requests.
 */
public class UpdateOperationHandler implements JdbcOperationHandler<UpdateRequest, UpdateResult> {

    private final JdbcUpdateExecutor updateExecutor;

    public UpdateOperationHandler(JdbcUpdateExecutor updateExecutor) {
        this.updateExecutor = Objects.requireNonNull(updateExecutor, "JdbcUpdateExecutor must not be null");
    }

    @Override
    public boolean supports(OperationType operationType) {
        return operationType != null && OperationType.UPDATE.name().equalsIgnoreCase(operationType.name());
    }

    @Override
    public UpdateResult execute(UpdateRequest request, ExecutionOptions options) {
        UpdateRequest effective = options != null && options != ExecutionOptions.DEFAULT ?
                UpdateRequest.builder()
                        .sql(request.getSql())
                        .namedParameters(request.isNamedParameters() ? request.getNamedParameters() : null)
                        .positionalParameters(!request.isNamedParameters() ? request.getPositionalParameters() : null)
                        .returnGeneratedKeys(request.isReturnGeneratedKeys())
                        .keyColumnNames(request.getKeyColumnNames())
                        .expectedAffectedRows(request.getExpectedAffectedRows().orElse(null))
                        .options(options)
                        .build() : request;
        return updateExecutor.update(effective);
    }

    @Override
    public OperationType getOperationType() {
        return OperationType.UPDATE;
    }
}
