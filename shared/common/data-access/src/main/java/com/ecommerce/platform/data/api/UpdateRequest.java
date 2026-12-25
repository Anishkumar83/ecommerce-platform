package com.ecommerce.platform.data.api;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Immutable request encapsulation for executing SQL update, insert, or delete statements.
 */
public final class UpdateRequest {

    private final String sql;
    private final Map<String, Object> namedParameters;
    private final List<Object> positionalParameters;
    private final boolean isNamedParameters;
    private final boolean returnGeneratedKeys;
    private final String[] keyColumnNames;
    private final Integer expectedAffectedRows;
    private final ExecutionOptions options;

    private UpdateRequest(Builder builder) {
        this.sql = Objects.requireNonNull(builder.sql, "SQL must not be null");
        this.isNamedParameters = builder.isNamedParameters;
        if (isNamedParameters) {
            this.namedParameters = Collections.unmodifiableMap(new HashMap<>(builder.namedParameters));
            this.positionalParameters = Collections.emptyList();
        } else {
            this.positionalParameters = Collections.unmodifiableList(new ArrayList<>(builder.positionalParameters));
            this.namedParameters = Collections.emptyMap();
        }
        this.returnGeneratedKeys = builder.returnGeneratedKeys;
        this.keyColumnNames = builder.keyColumnNames != null ? builder.keyColumnNames.clone() : new String[0];
        this.expectedAffectedRows = builder.expectedAffectedRows;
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

    public boolean isReturnGeneratedKeys() {
        return returnGeneratedKeys;
    }

    public String[] getKeyColumnNames() {
        return keyColumnNames.clone();
    }

    public Optional<Integer> getExpectedAffectedRows() {
        return Optional.ofNullable(expectedAffectedRows);
    }

    public ExecutionOptions getOptions() {
        return options;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static UpdateRequest of(String sql) {
        return builder().sql(sql).build();
    }

    public static UpdateRequest of(String sql, Map<String, Object> namedParameters) {
        return builder().sql(sql).namedParameters(namedParameters).build();
    }

    public static UpdateRequest of(String sql, List<Object> positionalParameters) {
        return builder().sql(sql).positionalParameters(positionalParameters).build();
    }

    public static final class Builder {
        private String sql;
        private Map<String, Object> namedParameters = new HashMap<>();
        private List<Object> positionalParameters = new ArrayList<>();
        private boolean isNamedParameters = false;
        private boolean returnGeneratedKeys = false;
        private String[] keyColumnNames;
        private Integer expectedAffectedRows;
        private ExecutionOptions options = ExecutionOptions.DEFAULT;

        public Builder sql(String sql) {
            this.sql = sql;
            return this;
        }

        public Builder namedParameters(Map<String, Object> namedParameters) {
            if (namedParameters != null) {
                this.namedParameters = new HashMap<>(namedParameters);
                this.isNamedParameters = true;
            }
            return this;
        }

        public Builder param(String name, Object value) {
            this.namedParameters.put(name, value);
            this.isNamedParameters = true;
            return this;
        }

        public Builder positionalParameters(List<Object> positionalParameters) {
            if (positionalParameters != null) {
                this.positionalParameters = new ArrayList<>(positionalParameters);
                this.isNamedParameters = false;
            }
            return this;
        }

        public Builder params(Object... positionalParameters) {
            if (positionalParameters != null) {
                this.positionalParameters = new ArrayList<>(Arrays.asList(positionalParameters));
                this.isNamedParameters = false;
            }
            return this;
        }

        public Builder returnGeneratedKeys(boolean returnGeneratedKeys) {
            this.returnGeneratedKeys = returnGeneratedKeys;
            return this;
        }

        public Builder keyColumnNames(String... keyColumnNames) {
            this.keyColumnNames = keyColumnNames;
            if (keyColumnNames != null && keyColumnNames.length > 0) {
                this.returnGeneratedKeys = true;
            }
            return this;
        }

        public Builder expectedAffectedRows(Integer expectedAffectedRows) {
            this.expectedAffectedRows = expectedAffectedRows;
            return this;
        }

        public Builder options(ExecutionOptions options) {
            this.options = options;
            return this;
        }

        public UpdateRequest build() {
            return new UpdateRequest(this);
        }
    }
}
