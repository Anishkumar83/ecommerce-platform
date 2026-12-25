package com.ecommerce.platform.data.jdbc.batch;

import com.ecommerce.platform.data.api.BatchRequest;
import com.ecommerce.platform.data.api.BatchResponse;
import com.ecommerce.platform.data.api.BatchResult;
import com.ecommerce.platform.data.api.ExecutionMetadata;
import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.exception.ExceptionClassifier;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.observability.ExecutionContext;
import com.ecommerce.platform.data.observability.ExecutionResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.core.namedparam.SqlParameterSourceUtils;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Production implementation of {@link JdbcBatchExecutor} supporting chunked batching.
 */
@Slf4j
public class JdbcBatchExecutorImpl implements JdbcBatchExecutor {

    private final JdbcTemplate jdbcTemplate;
    private final NamedParameterJdbcTemplate namedParameterJdbcTemplate;
    private final DataAccessListener listener;

    public JdbcBatchExecutorImpl(JdbcTemplate jdbcTemplate, DataAccessListener listener) {
        this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "JdbcTemplate must not be null");
        this.namedParameterJdbcTemplate = new NamedParameterJdbcTemplate(jdbcTemplate);
        this.listener = listener != null ? listener : new DataAccessListener() {};
    }

    @Override
    public BatchResult executeBatch(BatchRequest request) {
        Objects.requireNonNull(request, "BatchRequest must not be null");
        ExecutionContext context = new ExecutionContext("BATCH", "BATCH", request.getSql(), request.getOptions());
        listener.beforeExecute(context);

        long start = System.nanoTime();
        try {
            int totalSize = request.size();
            if (totalSize == 0) {
                return new BatchResult(new int[0]);
            }

            List<Integer> accumulatedAffectedRows = new ArrayList<>(totalSize);
            int chunkSize = request.getBatchSize();

            if (request.isNamedParameters()) {
                List<Map<String, Object>> allNamed = request.getNamedParameterSets();
                for (int i = 0; i < totalSize; i += chunkSize) {
                    int end = Math.min(i + chunkSize, totalSize);
                    List<Map<String, Object>> chunk = allNamed.subList(i, end);
                    int[] chunkResults = executeWithTimeout(request.getOptions(), () ->
                            namedParameterJdbcTemplate.batchUpdate(request.getSql(),
                                    SqlParameterSourceUtils.createBatch(chunk)));
                    for (int r : chunkResults) {
                        accumulatedAffectedRows.add(r);
                    }
                }
            } else {
                List<Object[]> allPositional = request.getPositionalParameterSets();
                for (int i = 0; i < totalSize; i += chunkSize) {
                    int end = Math.min(i + chunkSize, totalSize);
                    List<Object[]> chunk = allPositional.subList(i, end);
                    int[] chunkResults = executeWithTimeout(request.getOptions(), () ->
                            jdbcTemplate.batchUpdate(request.getSql(), chunk));
                    for (int r : chunkResults) {
                        accumulatedAffectedRows.add(r);
                    }
                }
            }

            int[] finalResults = new int[accumulatedAffectedRows.size()];
            for (int i = 0; i < accumulatedAffectedRows.size(); i++) {
                finalResults[i] = accumulatedAffectedRows.get(i);
            }

            BatchResult batchResult = new BatchResult(finalResults);
            Duration duration = Duration.ofNanos(System.nanoTime() - start);
            listener.afterExecute(context, ExecutionResult.ofBatch(batchResult.getTotalAffectedRows(), finalResults.length, duration));
            return batchResult;
        } catch (Throwable ex) {
            listener.onError(context, ex);
            throw ExceptionClassifier.translate("BATCH", request.getSql(), ex);
        }
    }

    @Override
    public BatchResponse executeBatchResponse(BatchRequest request) {
        Objects.requireNonNull(request, "BatchRequest must not be null");
        ExecutionContext context = new ExecutionContext("BATCH", "BATCH", request.getSql(), request.getOptions());
        BatchResult result = executeBatch(request);
        ExecutionMetadata metadata = context.toMetadata(result.getTotalAffectedRows(), false, 0, "JDBC");
        return BatchResponse.of(result.getTotalAffectedRows(), result.getBatchAffectedRows(), metadata);
    }

    @Override
    public int[] batchUpdate(String sql, List<Object[]> batchArgs) {
        BatchRequest req = BatchRequest.builder().sql(sql).positionalParameterSets(batchArgs).build();
        return executeBatch(req).getBatchAffectedRows();
    }

    @Override
    public int[] batchUpdateNamed(String sql, List<Map<String, Object>> batchValues) {
        BatchRequest req = BatchRequest.builder().sql(sql).namedParameterSets(batchValues).build();
        return executeBatch(req).getBatchAffectedRows();
    }

    private <R> R executeWithTimeout(ExecutionOptions options, java.util.function.Supplier<R> execution) {
        Optional<Duration> timeout = options.getTimeout();
        if (timeout.isPresent()) {
            int originalTimeout = jdbcTemplate.getQueryTimeout();
            try {
                jdbcTemplate.setQueryTimeout((int) timeout.get().toSeconds());
                return execution.get();
            } finally {
                jdbcTemplate.setQueryTimeout(originalTimeout);
            }
        }
        return execution.get();
    }
}
