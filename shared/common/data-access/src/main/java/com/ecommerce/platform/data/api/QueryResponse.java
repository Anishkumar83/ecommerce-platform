package com.ecommerce.platform.data.api;

import java.io.Serializable;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/**
 * Strongly typed response DTO encapsulating query results and execution metadata.
 *
 * @param data              Result records list
 * @param count             Number of returned rows
 * @param executionMetadata Execution and observability metadata
 * @param <T>               Result row type
 */
public record QueryResponse<T>(
        List<T> data,
        int count,
        ExecutionMetadata executionMetadata
) implements Serializable {

    public QueryResponse {
        data = data != null ? Collections.unmodifiableList(data) : Collections.emptyList();
    }

    public List<T> getData() {
        return data;
    }

    public int getCount() {
        return count;
    }

    public ExecutionMetadata getExecutionMetadata() {
        return executionMetadata;
    }

    public boolean hasData() {
        return !data.isEmpty();
    }

    public boolean isSuccess() {
        return true;
    }

    public static <T> QueryResponse<T> of(List<T> data, ExecutionMetadata metadata) {
        int size = data != null ? data.size() : 0;
        return new QueryResponse<>(data, size, metadata);
    }

    public static <T> QueryResponse<T> empty(ExecutionMetadata metadata) {
        return new QueryResponse<>(Collections.emptyList(), 0, metadata);
    }

    public Optional<T> first() {
        return (data != null && !data.isEmpty()) ? Optional.of(data.getFirst()) : Optional.empty();
    }

    public boolean isEmpty() {
        return count == 0;
    }
}
