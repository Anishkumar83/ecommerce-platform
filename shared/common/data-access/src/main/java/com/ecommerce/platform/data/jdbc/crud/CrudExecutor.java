package com.ecommerce.platform.data.jdbc.crud;

import com.ecommerce.platform.data.api.ExecutionOptions;

import java.util.Optional;

/**
 * Generic CRUD capability abstraction.
 * Enables services to perform basic entity persistence without creating domain repositories in the library.
 *
 * @param <T>  Entity model type
 * @param <ID> Primary identifier type
 */
public interface CrudExecutor<T, ID> {

    ID create(T entity, TableMetadata<T, ID> metadata, ExecutionOptions options);

    default ID create(T entity, TableMetadata<T, ID> metadata) {
        return create(entity, metadata, ExecutionOptions.DEFAULT);
    }

    Optional<T> findById(ID id, TableMetadata<T, ID> metadata, ExecutionOptions options);

    default Optional<T> findById(ID id, TableMetadata<T, ID> metadata) {
        return findById(id, metadata, ExecutionOptions.DEFAULT);
    }

    int update(T entity, TableMetadata<T, ID> metadata, boolean optimisticLock, ExecutionOptions options);

    default int update(T entity, TableMetadata<T, ID> metadata, boolean optimisticLock) {
        return update(entity, metadata, optimisticLock, ExecutionOptions.DEFAULT);
    }

    int deleteById(ID id, TableMetadata<T, ID> metadata, ExecutionOptions options);

    default int deleteById(ID id, TableMetadata<T, ID> metadata) {
        return deleteById(id, metadata, ExecutionOptions.DEFAULT);
    }

    CrudResponse<T, ID> execute(CrudRequest<T, ID> request);
}
