package com.ecommerce.platform.data.resolver;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.api.QueryRequest;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import org.springframework.jdbc.core.RowMapper;

import java.util.List;
import java.util.Objects;

/**
 * Standard operation handler for SELECT / Query requests.
 */
public class QueryOperationHandler implements JdbcOperationHandler<QueryRequest<?>, List<?>> {

    private final JdbcQueryExecutor queryExecutor;

    public QueryOperationHandler(JdbcQueryExecutor queryExecutor) {
        this.queryExecutor = Objects.requireNonNull(queryExecutor, "JdbcQueryExecutor must not be null");
    }

    @Override
    public boolean supports(OperationType operationType) {
        return operationType != null && OperationType.QUERY.name().equalsIgnoreCase(operationType.name());
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<?> execute(QueryRequest<?> request, ExecutionOptions options) {
        QueryRequest<Object> effective = (QueryRequest<Object>) (options != null && options != ExecutionOptions.DEFAULT ?
                QueryRequest.<Object>builder()
                        .sql(request.getSql())
                        .namedParameters(request.isNamedParameters() ? request.getNamedParameters() : null)
                        .positionalParameters(!request.isNamedParameters() ? request.getPositionalParameters() : null)
                        .rowMapper((RowMapper<Object>) request.getRowMapper().orElse(null))
                        .expectedRows(request.getExpectedRows())
                        .options(options)
                        .build() : request);
        return queryExecutor.query(effective);
    }

    @Override
    public OperationType getOperationType() {
        return OperationType.QUERY;
    }
}
