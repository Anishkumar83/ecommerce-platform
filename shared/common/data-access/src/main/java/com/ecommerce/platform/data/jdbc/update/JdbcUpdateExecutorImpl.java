package com.ecommerce.platform.data.jdbc.update;

import com.ecommerce.platform.data.api.ExecutionMetadata;
import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.api.UpdateRequest;
import com.ecommerce.platform.data.api.UpdateResponse;
import com.ecommerce.platform.data.api.UpdateResult;
import com.ecommerce.platform.data.exception.DataAccessConstraintException;
import com.ecommerce.platform.data.exception.ExceptionClassifier;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.observability.ExecutionContext;
import com.ecommerce.platform.data.observability.ExecutionResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.ArgumentPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.Duration;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Production implementation of {@link JdbcUpdateExecutor}.
 */
@Slf4j
public class JdbcUpdateExecutorImpl implements JdbcUpdateExecutor {

    private final JdbcTemplate jdbcTemplate;
    private final NamedParameterJdbcTemplate namedParameterJdbcTemplate;
    private final DataAccessListener listener;

    public JdbcUpdateExecutorImpl(JdbcTemplate jdbcTemplate, DataAccessListener listener) {
        this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "JdbcTemplate must not be null");
        this.namedParameterJdbcTemplate = new NamedParameterJdbcTemplate(jdbcTemplate);
        this.listener = listener != null ? listener : new DataAccessListener() {};
    }

    @Override
    public UpdateResult update(UpdateRequest request) {
        Objects.requireNonNull(request, "UpdateRequest must not be null");
        ExecutionContext context = new ExecutionContext("UPDATE", "UPDATE", request.getSql(), request.getOptions());
        listener.beforeExecute(context);

        long start = System.nanoTime();
        try {
            int affectedRows;
            List<Map<String, Object>> keys = Collections.emptyList();

            if (request.isReturnGeneratedKeys()) {
                KeyHolder keyHolder = new GeneratedKeyHolder();
                if (request.isNamedParameters()) {
                    MapSqlParameterSource paramSource = new MapSqlParameterSource(request.getNamedParameters());
                    String[] keyColumns = request.getKeyColumnNames();
                    if (keyColumns != null && keyColumns.length > 0) {
                        affectedRows = executeWithTimeout(request.getOptions(), () ->
                                namedParameterJdbcTemplate.update(request.getSql(), paramSource, keyHolder, keyColumns));
                    } else {
                        affectedRows = executeWithTimeout(request.getOptions(), () ->
                                namedParameterJdbcTemplate.update(request.getSql(), paramSource, keyHolder));
                    }
                } else {
                    affectedRows = executeWithTimeout(request.getOptions(), () ->
                            jdbcTemplate.update(con -> {
                                PreparedStatement ps;
                                String[] keyColumns = request.getKeyColumnNames();
                                if (keyColumns != null && keyColumns.length > 0) {
                                    ps = con.prepareStatement(request.getSql(), keyColumns);
                                } else {
                                    ps = con.prepareStatement(request.getSql(), Statement.RETURN_GENERATED_KEYS);
                                }
                                new ArgumentPreparedStatementSetter(request.getPositionalParameters().toArray()).setValues(ps);
                                return ps;
                            }, keyHolder));
                }
                keys = keyHolder.getKeyList();
            } else {
                if (request.isNamedParameters()) {
                    affectedRows = executeWithTimeout(request.getOptions(), () ->
                            namedParameterJdbcTemplate.update(request.getSql(), request.getNamedParameters()));
                } else {
                    affectedRows = executeWithTimeout(request.getOptions(), () ->
                            jdbcTemplate.update(request.getSql(), request.getPositionalParameters().toArray()));
                }
            }

            if (request.getExpectedAffectedRows().isPresent()) {
                int expected = request.getExpectedAffectedRows().get();
                if (affectedRows != expected) {
                    throw new DataAccessConstraintException("UPDATE", request.getSql(),
                            "Expected update to affect " + expected + " rows, but affected " + affectedRows, null);
                }
            }

            Duration duration = Duration.ofNanos(System.nanoTime() - start);
            listener.afterExecute(context, ExecutionResult.ofUpdate(affectedRows, duration));
            return UpdateResult.of(affectedRows, keys);
        } catch (Throwable ex) {
            listener.onError(context, ex);
            throw ExceptionClassifier.translate("UPDATE", request.getSql(), ex);
        }
    }

    @Override
    public UpdateResponse executeUpdate(UpdateRequest request) {
        Objects.requireNonNull(request, "UpdateRequest must not be null");
        ExecutionContext context = new ExecutionContext("UPDATE", "UPDATE", request.getSql(), request.getOptions());
        UpdateResult result = update(request);
        ExecutionMetadata metadata = context.toMetadata(result.getAffectedRows(), false, 0, "JDBC");
        return UpdateResponse.of(result.getAffectedRows(), result.getGeneratedKey().orElse(null), metadata);
    }

    @Override
    public int update(String sql, Object... params) {
        return update(UpdateRequest.builder().sql(sql).params(params).build()).getAffectedRows();
    }

    @Override
    public int update(String sql, Map<String, Object> params) {
        return update(UpdateRequest.builder().sql(sql).namedParameters(params).build()).getAffectedRows();
    }

    @Override
    public UpdateResult updateAndReturnGeneratedKeys(String sql, Map<String, Object> params, String... keyColumns) {
        return update(UpdateRequest.builder()
                .sql(sql)
                .namedParameters(params)
                .returnGeneratedKeys(true)
                .keyColumnNames(keyColumns)
                .build());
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
