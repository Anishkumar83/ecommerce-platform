package com.ecommerce.platform.data.api;

import org.springframework.jdbc.core.RowMapper;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Immutable request encapsulation for executing SQL queries.
 *
 * @param <T> Target result element type
 */
public final class QueryRequest<T> {

    private final String sql;
    private final Map<String, Object> namedParameters;
    private final List<Object> positionalParameters;
    private final RowMapper<T> rowMapper;
    private final ExpectedRows expectedRows;
    private final ExecutionOptions options;
    private final boolean isNamedParameters;

    private QueryRequest(Builder<T> builder) {
        this.sql = Objects.requireNonNull(builder.sql, "SQL must not be null");
        this.isNamedParameters = builder.isNamedParameters;
        if (isNamedParameters) {
            this.namedParameters = Collections.unmodifiableMap(new HashMap<>(builder.namedParameters));
            this.positionalParameters = Collections.emptyList();
        } else {
            this.positionalParameters = Collections.unmodifiableList(new ArrayList<>(builder.positionalParameters));
            this.namedParameters = Collections.emptyMap();
        }
        this.rowMapper = builder.rowMapper;
        this.expectedRows = Objects.requireNonNull(builder.expectedRows, "ExpectedRows must not be null");
        this.options = builder.options != null ? builder.options : ExecutionOptions.DEFAULT;
    }

    public String getSql() {
        return sql;
    }

    public boolean isNamedParameters() {
        return isNamedParameters;
    }

    public Map<String, Object> getNamedParameters() {
        return namedParameters;
    }

    public List<Object> getPositionalParameters() {
        return positionalParameters;
    }

    public Optional<RowMapper<T>> getRowMapper() {
        return Optional.ofNullable(rowMapper);
    }

    public ExpectedRows getExpectedRows() {
        return expectedRows;
    }

    public ExecutionOptions getOptions() {
        return options;
    }

    public static <T> Builder<T> builder() {
        return new Builder<>();
    }

    public static <T> QueryRequest<T> of(String sql, RowMapper<T> rowMapper) {
        return QueryRequest.<T>builder().sql(sql).rowMapper(rowMapper).build();
    }

    public static <T> QueryRequest<T> of(String sql, Map<String, Object> namedParams, RowMapper<T> rowMapper) {
        return QueryRequest.<T>builder().sql(sql).namedParameters(namedParams).rowMapper(rowMapper).build();
    }

    public static <T> QueryRequest<T> of(String sql, List<Object> positionalParams, RowMapper<T> rowMapper) {
        return QueryRequest.<T>builder().sql(sql).positionalParameters(positionalParams).rowMapper(rowMapper).build();
    }

    public static final class Builder<T> {
        private String sql;
        private Map<String, Object> namedParameters = new HashMap<>();
        private List<Object> positionalParameters = new ArrayList<>();
        private boolean isNamedParameters = false;
        private RowMapper<T> rowMapper;
        private ExpectedRows expectedRows = ExpectedRows.ANY;
        private ExecutionOptions options = ExecutionOptions.DEFAULT;

        public Builder<T> sql(String sql) {
            this.sql = sql;
            return this;
        }

        public Builder<T> namedParameters(Map<String, Object> namedParameters) {
            if (namedParameters != null) {
                this.namedParameters = new HashMap<>(namedParameters);
                this.isNamedParameters = true;
            }
            return this;
        }

        public Builder<T> param(String name, Object value) {
            this.namedParameters.put(name, value);
            this.isNamedParameters = true;
            return this;
        }

        public Builder<T> positionalParameters(List<Object> positionalParameters) {
            if (positionalParameters != null) {
                this.positionalParameters = new ArrayList<>(positionalParameters);
                this.isNamedParameters = false;
            }
            return this;
        }

        public Builder<T> params(Object... positionalParameters) {
            if (positionalParameters != null) {
                this.positionalParameters = new ArrayList<>(Arrays.asList(positionalParameters));
                this.isNamedParameters = false;
            }
            return this;
        }

        public Builder<T> rowMapper(RowMapper<T> rowMapper) {
            this.rowMapper = rowMapper;
            return this;
        }

        public Builder<T> expectedRows(ExpectedRows expectedRows) {
            this.expectedRows = expectedRows;
            return this;
        }

        public Builder<T> options(ExecutionOptions options) {
            this.options = options;
            return this;
        }

        public QueryRequest<T> build() {
            return new QueryRequest<>(this);
        }
    }
}
