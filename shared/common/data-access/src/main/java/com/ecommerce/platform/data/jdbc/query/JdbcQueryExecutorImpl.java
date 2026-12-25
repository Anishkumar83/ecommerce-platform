package com.ecommerce.platform.data.jdbc.query;

import com.ecommerce.platform.data.api.ExecutionMetadata;
import com.ecommerce.platform.data.api.ExpectedRows;
import com.ecommerce.platform.data.api.QueryRequest;
import com.ecommerce.platform.data.api.QueryResponse;
import com.ecommerce.platform.data.exception.DataAccessMappingException;
import com.ecommerce.platform.data.exception.DataAccessQueryException;
import com.ecommerce.platform.data.exception.ExceptionClassifier;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.observability.ExecutionContext;
import com.ecommerce.platform.data.observability.ExecutionResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.ColumnMapRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Production implementation of {@link JdbcQueryExecutor}.
 */
@Slf4j
public class JdbcQueryExecutorImpl implements JdbcQueryExecutor {

    private final JdbcTemplate jdbcTemplate;
    private final NamedParameterJdbcTemplate namedParameterJdbcTemplate;
    private final DataAccessListener listener;

    public JdbcQueryExecutorImpl(JdbcTemplate jdbcTemplate, DataAccessListener listener) {
        this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "JdbcTemplate must not be null");
        this.namedParameterJdbcTemplate = new NamedParameterJdbcTemplate(jdbcTemplate);
        this.listener = listener != null ? listener : new DataAccessListener() {};
    }

    @Override
    public <T> List<T> query(QueryRequest<T> request) {
        Objects.requireNonNull(request, "QueryRequest must not be null");
        ExecutionContext context = new ExecutionContext("QUERY", "QUERY", request.getSql(), request.getOptions());
        listener.beforeExecute(context);

        long start = System.nanoTime();
        try {
            RowMapper<T> mapper = request.getRowMapper().orElseThrow(() ->
                    new DataAccessMappingException("RowMapper must be provided for QueryRequest"));

            List<T> results;
            if (request.isNamedParameters()) {
                results = executeWithTimeout(request, () ->
                        namedParameterJdbcTemplate.query(request.getSql(), request.getNamedParameters(), mapper));
            } else {
                results = executeWithTimeout(request, () ->
                        jdbcTemplate.query(request.getSql(), mapper, request.getPositionalParameters().toArray()));
            }

            validateExpectedRows(results, request.getExpectedRows(), request.getSql());

            Duration duration = Duration.ofNanos(System.nanoTime() - start);
            listener.afterExecute(context, ExecutionResult.ofQuery(results.size(), duration));
            return results;
        } catch (Throwable ex) {
            listener.onError(context, ex);
            throw ExceptionClassifier.translate("QUERY", request.getSql(), ex);
        }
    }

    @Override
    public <T> QueryResponse<T> queryForResponse(QueryRequest<T> request) {
        Objects.requireNonNull(request, "QueryRequest must not be null");
        ExecutionContext context = new ExecutionContext("QUERY", "QUERY", request.getSql(), request.getOptions());
        listener.beforeExecute(context);

        long start = System.nanoTime();
        try {
            RowMapper<T> mapper = request.getRowMapper().orElseThrow(() ->
                    new DataAccessMappingException("RowMapper must be provided for QueryRequest"));

            List<T> results;
            if (request.isNamedParameters()) {
                results = executeWithTimeout(request, () ->
                        namedParameterJdbcTemplate.query(request.getSql(), request.getNamedParameters(), mapper));
            } else {
                results = executeWithTimeout(request, () ->
                        jdbcTemplate.query(request.getSql(), mapper, request.getPositionalParameters().toArray()));
            }

            validateExpectedRows(results, request.getExpectedRows(), request.getSql());

            Duration duration = Duration.ofNanos(System.nanoTime() - start);
            listener.afterExecute(context, ExecutionResult.ofQuery(results.size(), duration));

            ExecutionMetadata metadata = context.toMetadata(results.size(), false, 0, "JDBC");
            return QueryResponse.of(results, metadata);
        } catch (Throwable ex) {
            listener.onError(context, ex);
            throw ExceptionClassifier.translate("QUERY", request.getSql(), ex);
        }
    }

    @Override
    public <T> Optional<T> queryForOptional(QueryRequest<T> request) {
        QueryRequest<T> req = request.getExpectedRows() == ExpectedRows.ANY ?
                QueryRequest.<T>builder()
                        .sql(request.getSql())
                        .namedParameters(request.isNamedParameters() ? request.getNamedParameters() : null)
                        .positionalParameters(!request.isNamedParameters() ? request.getPositionalParameters() : null)
                        .rowMapper(request.getRowMapper().orElse(null))
                        .expectedRows(ExpectedRows.AT_MOST_ONE)
                        .options(request.getOptions())
                        .build() : request;

        List<T> list = query(req);
        return list.isEmpty() ? Optional.empty() : Optional.of(list.getFirst());
    }

    @Override
    public <T> T queryForObject(QueryRequest<T> request) {
        QueryRequest<T> req = request.getExpectedRows() == ExpectedRows.ANY ?
                QueryRequest.<T>builder()
                        .sql(request.getSql())
                        .namedParameters(request.isNamedParameters() ? request.getNamedParameters() : null)
                        .positionalParameters(!request.isNamedParameters() ? request.getPositionalParameters() : null)
                        .rowMapper(request.getRowMapper().orElse(null))
                        .expectedRows(ExpectedRows.EXACTLY_ONE)
                        .options(request.getOptions())
                        .build() : request;

        List<T> list = query(req);
        return list.getFirst();
    }

    @Override
    public <T> List<T> queryForList(String sql, RowMapper<T> mapper, Object... params) {
        return query(QueryRequest.<T>builder().sql(sql).params(params).rowMapper(mapper).build());
    }

    @Override
    public <T> Optional<T> queryForOptional(String sql, RowMapper<T> mapper, Object... params) {
        return queryForOptional(QueryRequest.<T>builder().sql(sql).params(params).rowMapper(mapper).build());
    }

    @Override
    public <T> T queryForObject(String sql, RowMapper<T> mapper, Object... params) {
        return queryForObject(QueryRequest.<T>builder().sql(sql).params(params).rowMapper(mapper).build());
    }

    @Override
    public <T> List<T> queryForList(String sql, Map<String, Object> params, RowMapper<T> mapper) {
        return query(QueryRequest.<T>builder().sql(sql).namedParameters(params).rowMapper(mapper).build());
    }

    @Override
    public <T> Optional<T> queryForOptional(String sql, Map<String, Object> params, RowMapper<T> mapper) {
        return queryForOptional(QueryRequest.<T>builder().sql(sql).namedParameters(params).rowMapper(mapper).build());
    }

    @Override
    public <T> T queryForObject(String sql, Map<String, Object> params, RowMapper<T> mapper) {
        return queryForObject(QueryRequest.<T>builder().sql(sql).namedParameters(params).rowMapper(mapper).build());
    }

    @Override
    public List<Map<String, Object>> queryForList(String sql, Object... params) {
        return query(QueryRequest.<Map<String, Object>>builder().sql(sql).params(params).rowMapper(new ColumnMapRowMapper()).build());
    }

    @Override
    public List<Map<String, Object>> queryForList(String sql, Map<String, Object> params) {
        return query(QueryRequest.<Map<String, Object>>builder().sql(sql).namedParameters(params).rowMapper(new ColumnMapRowMapper()).build());
    }

    @Override
    public Map<String, Object> queryForMap(String sql, Object... params) {
        QueryRequest<Map<String, Object>> req = QueryRequest.<Map<String, Object>>builder()
                .sql(sql)
                .params(params)
                .rowMapper(new ColumnMapRowMapper())
                .expectedRows(ExpectedRows.EXACTLY_ONE)
                .build();
        return queryForObject(req);
    }

    @Override
    public Map<String, Object> queryForMap(QueryRequest<?> request) {
        QueryRequest<Map<String, Object>> req = QueryRequest.<Map<String, Object>>builder()
                .sql(request.getSql())
                .namedParameters(request.isNamedParameters() ? request.getNamedParameters() : null)
                .positionalParameters(!request.isNamedParameters() ? request.getPositionalParameters() : null)
                .rowMapper(new ColumnMapRowMapper())
                .expectedRows(request.getExpectedRows() != ExpectedRows.ANY ? request.getExpectedRows() : ExpectedRows.EXACTLY_ONE)
                .options(request.getOptions())
                .build();
        return queryForObject(req);
    }

    private <R> R executeWithTimeout(QueryRequest<?> request, java.util.function.Supplier<R> execution) {
        Optional<Duration> timeout = request.getOptions().getTimeout();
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

    private <T> void validateExpectedRows(List<T> results, ExpectedRows expected, String sql) {
        int size = results.size();
        if (expected == ExpectedRows.EXACTLY_ONE) {
            if (size == 0) {
                throw new DataAccessQueryException("QUERY", sql, "Expected exactly one row but query returned zero rows", null);
            } else if (size > 1) {
                throw new DataAccessQueryException("QUERY", sql, "Expected exactly one row but query returned " + size + " rows", null);
            }
        } else if (expected == ExpectedRows.AT_MOST_ONE) {
            if (size > 1) {
                throw new DataAccessQueryException("QUERY", sql, "Expected at most one row but query returned " + size + " rows", null);
            }
        }
    }
}
