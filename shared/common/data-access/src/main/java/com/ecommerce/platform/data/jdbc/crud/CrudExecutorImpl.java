package com.ecommerce.platform.data.jdbc.crud;

import com.ecommerce.platform.data.api.ExecutionMetadata;
import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.api.QueryRequest;
import com.ecommerce.platform.data.api.UpdateRequest;
import com.ecommerce.platform.data.api.UpdateResult;
import com.ecommerce.platform.data.dialect.DatabaseDialect;
import com.ecommerce.platform.data.exception.DataAccessConstraintException;
import com.ecommerce.platform.data.exception.DataAccessOptimisticLockException;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Production implementation of {@link CrudExecutor}.
 */
@Slf4j
@RequiredArgsConstructor
public class CrudExecutorImpl<T, ID> implements CrudExecutor<T, ID> {

    private final JdbcQueryExecutor queryExecutor;
    private final JdbcUpdateExecutor updateExecutor;
    private final DatabaseDialect dialect;

    @Override
    @SuppressWarnings("unchecked")
    public ID create(T entity, TableMetadata<T, ID> metadata, ExecutionOptions options) {
        Objects.requireNonNull(entity, "Entity must not be null");
        Objects.requireNonNull(metadata, "TableMetadata must not be null");

        Map<String, Object> values = new HashMap<>(metadata.getColumnExtractor().apply(entity));

        // If version column is configured and value not set, initialize to 1L
        if (metadata.getVersionColumnName().isPresent()) {
            String vCol = metadata.getVersionColumnName().get();
            values.putIfAbsent(vCol, 1L);
        }

        List<String> columns = new ArrayList<>(values.keySet());
        List<String> placeholders = new ArrayList<>();
        for (String col : columns) {
            placeholders.add(":" + col);
        }

        String sql = "INSERT INTO " + metadata.getTableName() +
                " (" + String.join(", ", columns) + ") VALUES (" + String.join(", ", placeholders) + ")";

        UpdateRequest.Builder builder = UpdateRequest.builder()
                .sql(sql)
                .namedParameters(values)
                .options(options);

        if (metadata.isIdGenerated()) {
            builder.keyColumnNames(metadata.getIdColumnName());
        }

        UpdateResult result = updateExecutor.update(builder.build());

        if (metadata.isIdGenerated()) {
            Object genKey = result.getFirstGeneratedKey().orElseThrow(() ->
                    new DataAccessConstraintException("INSERT", sql, "Failed to retrieve generated key for " + metadata.getTableName(), null));
            return (ID) genKey;
        } else {
            return metadata.getIdExtractor().apply(entity);
        }
    }

    @Override
    public Optional<T> findById(ID id, TableMetadata<T, ID> metadata, ExecutionOptions options) {
        Objects.requireNonNull(id, "ID must not be null");
        Objects.requireNonNull(metadata, "TableMetadata must not be null");

        String sql = "SELECT * FROM " + metadata.getTableName() + " WHERE " + metadata.getIdColumnName() + " = :id";

        QueryRequest<T> request = QueryRequest.<T>builder()
                .sql(sql)
                .param("id", id)
                .rowMapper(metadata.getRowMapper())
                .options(options)
                .build();

        return queryExecutor.queryForOptional(request);
    }

    @Override
    public int update(T entity, TableMetadata<T, ID> metadata, boolean optimisticLock, ExecutionOptions options) {
        Objects.requireNonNull(entity, "Entity must not be null");
        Objects.requireNonNull(metadata, "TableMetadata must not be null");

        ID id = metadata.getIdExtractor().apply(entity);
        Objects.requireNonNull(id, "Entity ID must not be null for update");

        Map<String, Object> values = new HashMap<>(metadata.getColumnExtractor().apply(entity));
        values.remove(metadata.getIdColumnName());

        StringBuilder sql = new StringBuilder("UPDATE ").append(metadata.getTableName()).append(" SET ");

        if (optimisticLock && metadata.getVersionColumnName().isPresent()) {
            String vCol = metadata.getVersionColumnName().get();
            Long currentVersion = metadata.getVersionExtractor().orElseThrow(() ->
                    new DataAccessConstraintException("Version extractor required for optimistic locking")).apply(entity);

            if (currentVersion == null) {
                throw new DataAccessConstraintException("Current version must not be null for optimistic locking");
            }

            values.put(vCol, currentVersion + 1);
            values.put("old_version_param", currentVersion);
            values.put("id_param", id);

            List<String> setClauses = new ArrayList<>();
            for (String col : values.keySet()) {
                if (!col.equals("old_version_param") && !col.equals("id_param")) {
                    setClauses.add(col + " = :" + col);
                }
            }
            sql.append(String.join(", ", setClauses));
            sql.append(" WHERE ").append(metadata.getIdColumnName()).append(" = :id_param AND ")
               .append(vCol).append(" = :old_version_param");
        } else {
            values.put("id_param", id);
            List<String> setClauses = new ArrayList<>();
            for (String col : values.keySet()) {
                if (!col.equals("id_param")) {
                    setClauses.add(col + " = :" + col);
                }
            }
            sql.append(String.join(", ", setClauses));
            sql.append(" WHERE ").append(metadata.getIdColumnName()).append(" = :id_param");
        }

        UpdateRequest request = UpdateRequest.builder()
                .sql(sql.toString())
                .namedParameters(values)
                .options(options)
                .build();

        UpdateResult result = updateExecutor.update(request);
        if (result.getAffectedRows() == 0) {
            if (optimisticLock && metadata.getVersionColumnName().isPresent()) {
                throw new DataAccessOptimisticLockException("UPDATE", sql.toString(),
                        "Optimistic lock conflict or entity not found on update for table: " + metadata.getTableName());
            } else {
                throw new DataAccessConstraintException("UPDATE", sql.toString(),
                        "Update affected 0 rows for table: " + metadata.getTableName(), null);
            }
        }

        return result.getAffectedRows();
    }

    @Override
    public int deleteById(ID id, TableMetadata<T, ID> metadata, ExecutionOptions options) {
        Objects.requireNonNull(id, "ID must not be null");
        Objects.requireNonNull(metadata, "TableMetadata must not be null");

        String sql = "DELETE FROM " + metadata.getTableName() + " WHERE " + metadata.getIdColumnName() + " = :id";
        UpdateRequest request = UpdateRequest.builder()
                .sql(sql)
                .param("id", id)
                .options(options)
                .build();

        return updateExecutor.update(request).getAffectedRows();
    }

    @Override
    public CrudResponse<T, ID> execute(CrudRequest<T, ID> request) {
        Objects.requireNonNull(request, "CrudRequest must not be null");
        TableMetadata<T, ID> metadata = request.metadata();
        ExecutionMetadata execMeta = ExecutionMetadata.builder()
                .operationType("CRUD")
                .databaseType(dialect.getDatabaseProductName())
                .build();

        if (request.entity().isPresent() && request.id().isEmpty()) {
            ID generatedId = create(request.entity().get(), metadata);
            return CrudResponse.ofId(generatedId, execMeta);
        } else if (request.id().isPresent() && request.entity().isEmpty()) {
            Optional<T> found = findById(request.id().get(), metadata);
            return CrudResponse.ofEntity(found.orElse(null), request.id().get(), execMeta);
        } else if (request.id().isPresent() && request.entity().isPresent()) {
            int updated = update(request.entity().get(), metadata, false);
            return CrudResponse.ofAffectedRows(updated, execMeta);
        }
        return CrudResponse.empty(execMeta);
    }
}
