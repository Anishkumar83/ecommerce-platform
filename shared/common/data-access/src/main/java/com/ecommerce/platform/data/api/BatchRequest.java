package com.ecommerce.platform.data.api;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Immutable request encapsulation for executing batch statements.
 */
public final class BatchRequest {

    public static final int DEFAULT_BATCH_SIZE = 500;

    private final String sql;
    private final List<Map<String, Object>> namedParameterSets;
    private final List<Object[]> positionalParameterSets;
    private final boolean isNamedParameters;
    private final int batchSize;
    private final ExecutionOptions options;

    private BatchRequest(Builder builder) {
        this.sql = Objects.requireNonNull(builder.sql, "SQL must not be null");
        this.isNamedParameters = builder.isNamedParameters;
        if (isNamedParameters) {
            this.namedParameterSets = Collections.unmodifiableList(new ArrayList<>(builder.namedParameterSets));
            this.positionalParameterSets = Collections.emptyList();
        } else {
            this.positionalParameterSets = Collections.unmodifiableList(new ArrayList<>(builder.positionalParameterSets));
            this.namedParameterSets = Collections.emptyList();
        }
        this.batchSize = builder.batchSize > 0 ? builder.batchSize : DEFAULT_BATCH_SIZE;
        this.options = builder.options != null ? builder.options : ExecutionOptions.DEFAULT;
    }

    public String getSql() {
        return sql;
    }

    public boolean isNamedParameters() {
        return isNamedParameters;
    }

    public List<Map<String, Object>> getNamedParameterSets() {
        return namedParameterSets;
    }

    public List<Object[]> getPositionalParameterSets() {
        return positionalParameterSets;
    }

    public int getBatchSize() {
        return batchSize;
    }

    public ExecutionOptions getOptions() {
        return options;
    }

    public int size() {
        return isNamedParameters ? namedParameterSets.size() : positionalParameterSets.size();
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private String sql;
        private List<Map<String, Object>> namedParameterSets = new ArrayList<>();
        private List<Object[]> positionalParameterSets = new ArrayList<>();
        private boolean isNamedParameters = false;
        private int batchSize = DEFAULT_BATCH_SIZE;
        private ExecutionOptions options = ExecutionOptions.DEFAULT;

        public Builder sql(String sql) {
            this.sql = sql;
            return this;
        }

        public Builder namedParameterSets(List<Map<String, Object>> namedParameterSets) {
            if (namedParameterSets != null) {
                this.namedParameterSets = new ArrayList<>(namedParameterSets);
                this.isNamedParameters = true;
            }
            return this;
        }

        public Builder positionalParameterSets(List<Object[]> positionalParameterSets) {
            if (positionalParameterSets != null) {
                this.positionalParameterSets = new ArrayList<>(positionalParameterSets);
                this.isNamedParameters = false;
            }
            return this;
        }

        public Builder addBatch(Object... params) {
            this.positionalParameterSets.add(params);
            this.isNamedParameters = false;
            return this;
        }

        public Builder addNamedBatch(Map<String, Object> params) {
            this.namedParameterSets.add(params);
            this.isNamedParameters = true;
            return this;
        }

        public Builder batchSize(int batchSize) {
            this.batchSize = batchSize;
            return this;
        }

        public Builder options(ExecutionOptions options) {
            this.options = options;
            return this;
        }

        public BatchRequest build() {
            return new BatchRequest(this);
        }
    }
}
