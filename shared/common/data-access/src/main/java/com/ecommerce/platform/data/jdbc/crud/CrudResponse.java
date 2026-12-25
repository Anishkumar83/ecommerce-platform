package com.ecommerce.platform.data.jdbc.crud;

import com.ecommerce.platform.data.api.ExecutionMetadata;

import java.io.Serializable;
import java.util.Optional;

/**
 * Strongly typed response DTO for generic CRUD operations.
 *
 * @param entity            Optional entity instance (e.g. from findById or create)
 * @param id                Optional primary key identifier
 * @param affectedRows      Number of modified rows
 * @param executionMetadata Execution duration and tracing metadata
 * @param <T>               Entity type
 * @param <ID>              Identifier type
 */
public record CrudResponse<T, ID>(
        Optional<T> entity,
        Optional<ID> id,
        int affectedRows,
        ExecutionMetadata executionMetadata
) implements Serializable {

    public Optional<T> getEntity() {
        return entity;
    }

    public Optional<ID> getId() {
        return id;
    }

    public int getAffectedRows() {
        return affectedRows;
    }

    public int getRowsAffected() {
        return affectedRows;
    }

    public ExecutionMetadata getExecutionMetadata() {
        return executionMetadata;
    }

    public boolean isSuccess() {
        return true;
    }

    public static <T, ID> CrudResponse<T, ID> ofEntity(T entity, ID id, ExecutionMetadata metadata) {
        return new CrudResponse<>(Optional.ofNullable(entity), Optional.ofNullable(id), 1, metadata);
    }

    public static <T, ID> CrudResponse<T, ID> ofId(ID id, ExecutionMetadata metadata) {
        return new CrudResponse<>(Optional.empty(), Optional.ofNullable(id), 1, metadata);
    }

    public static <T, ID> CrudResponse<T, ID> ofAffectedRows(int affectedRows, ExecutionMetadata metadata) {
        return new CrudResponse<>(Optional.empty(), Optional.empty(), affectedRows, metadata);
    }

    public static <T, ID> CrudResponse<T, ID> empty(ExecutionMetadata metadata) {
        return new CrudResponse<>(Optional.empty(), Optional.empty(), 0, metadata);
    }
}
