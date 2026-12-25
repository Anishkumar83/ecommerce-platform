package com.ecommerce.platform.data.jdbc.crud;

import org.springframework.jdbc.core.RowMapper;

import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;

/**
 * Metadata descriptor configuring generic CRUD behavior for an arbitrary table.
 * Does not make assumptions about column naming (e.g. id, created_at, updated_at).
 *
 * @param <T>  Entity model type
 * @param <ID> Primary identifier type
 */
public final class TableMetadata<T, ID> {

    private final String tableName;
    private final String idColumnName;
    private final boolean idGenerated;
    private final String versionColumnName;
    private final Function<T, ID> idExtractor;
    private final Function<T, Long> versionExtractor;
    private final Function<T, Map<String, Object>> columnExtractor;
    private final RowMapper<T> rowMapper;

    private TableMetadata(Builder<T, ID> builder) {
        this.tableName = Objects.requireNonNull(builder.tableName, "Table name must not be null");
        this.idColumnName = Objects.requireNonNull(builder.idColumnName, "ID column name must not be null");
        this.idGenerated = builder.idGenerated;
        this.versionColumnName = builder.versionColumnName;
        this.idExtractor = Objects.requireNonNull(builder.idExtractor, "ID extractor must not be null");
        this.versionExtractor = builder.versionExtractor;
        this.columnExtractor = Objects.requireNonNull(builder.columnExtractor, "Column extractor must not be null");
        this.rowMapper = Objects.requireNonNull(builder.rowMapper, "RowMapper must not be null");
    }

    public String getTableName() {
        return tableName;
    }

    public String getIdColumnName() {
        return idColumnName;
    }

    public boolean isIdGenerated() {
        return idGenerated;
    }

    public Optional<String> getVersionColumnName() {
        return Optional.ofNullable(versionColumnName);
    }

    public Function<T, ID> getIdExtractor() {
        return idExtractor;
    }

    public Optional<Function<T, Long>> getVersionExtractor() {
        return Optional.ofNullable(versionExtractor);
    }

    public Function<T, Map<String, Object>> getColumnExtractor() {
        return columnExtractor;
    }

    public RowMapper<T> getRowMapper() {
        return rowMapper;
    }

    public static <T, ID> Builder<T, ID> builder() {
        return new Builder<>();
    }

    public static final class Builder<T, ID> {
        private String tableName;
        private String idColumnName = "id";
        private boolean idGenerated = true;
        private String versionColumnName;
        private Function<T, ID> idExtractor;
        private Function<T, Long> versionExtractor;
        private Function<T, Map<String, Object>> columnExtractor;
        private RowMapper<T> rowMapper;

        public Builder<T, ID> tableName(String tableName) {
            this.tableName = tableName;
            return this;
        }

        public Builder<T, ID> idColumnName(String idColumnName) {
            this.idColumnName = idColumnName;
            return this;
        }

        public Builder<T, ID> idGenerated(boolean idGenerated) {
            this.idGenerated = idGenerated;
            return this;
        }

        public Builder<T, ID> versionColumnName(String versionColumnName) {
            this.versionColumnName = versionColumnName;
            return this;
        }

        public Builder<T, ID> idExtractor(Function<T, ID> idExtractor) {
            this.idExtractor = idExtractor;
            return this;
        }

        public Builder<T, ID> versionExtractor(Function<T, Long> versionExtractor) {
            this.versionExtractor = versionExtractor;
            return this;
        }

        public Builder<T, ID> columnExtractor(Function<T, Map<String, Object>> columnExtractor) {
            this.columnExtractor = columnExtractor;
            return this;
        }

        public Builder<T, ID> rowMapper(RowMapper<T> rowMapper) {
            this.rowMapper = rowMapper;
            return this;
        }

        public TableMetadata<T, ID> build() {
            return new TableMetadata<>(this);
        }
    }
}
