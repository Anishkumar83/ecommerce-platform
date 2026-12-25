package com.ecommerce.platform.data.jdbc.crud;

import java.io.Serializable;
import java.util.Objects;
import java.util.Optional;

/**
 * Strongly typed request DTO for generic CRUD operations.
 *
 * @param metadata Table mapping and schema metadata
 * @param entity   Optional entity instance (for insert/update)
 * @param id       Optional entity identifier (for findById/update/delete)
 * @param <T>      Entity type
 * @param <ID>     Identifier type
 */
public record CrudRequest<T, ID>(
        TableMetadata<T, ID> metadata,
        Optional<T> entity,
        Optional<ID> id
) implements Serializable {

    public CrudRequest {
        Objects.requireNonNull(metadata, "TableMetadata must not be null");
        entity = entity != null ? entity : Optional.empty();
        id = id != null ? id : Optional.empty();
    }

    public static <T, ID> CrudRequest<T, ID> forCreate(TableMetadata<T, ID> metadata, T entity) {
        return new CrudRequest<>(metadata, Optional.of(entity), Optional.empty());
    }

    public static <T, ID> CrudRequest<T, ID> forId(TableMetadata<T, ID> metadata, ID id) {
        return new CrudRequest<>(metadata, Optional.empty(), Optional.of(id));
    }

    public static <T, ID> CrudRequest<T, ID> forUpdate(TableMetadata<T, ID> metadata, T entity, ID id) {
        return new CrudRequest<>(metadata, Optional.of(entity), Optional.of(id));
    }
}
