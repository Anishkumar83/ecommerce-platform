package com.ecommerce.platform.data.pagination;

import com.ecommerce.platform.data.api.ExecutionMetadata;

import java.io.Serializable;
import java.util.Collections;
import java.util.List;

/**
 * Strongly typed response DTO encapsulating paginated query results and metadata.
 *
 * @param content           Elements in the current page slice
 * @param page              Current 0-indexed page number
 * @param size              Page size
 * @param totalElements     Total matching elements across the dataset
 * @param totalPages        Total calculated pages
 * @param executionMetadata Execution metadata and duration tracking
 * @param <T>               Item entity type
 */
public record PageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        ExecutionMetadata executionMetadata
) implements Serializable {

    public PageResponse {
        content = content != null ? Collections.unmodifiableList(content) : Collections.emptyList();
    }

    public List<T> getContent() {
        return content;
    }

    public int getPage() {
        return page;
    }

    public int getPageNumber() {
        return page;
    }

    public int getSize() {
        return size;
    }

    public int getPageSize() {
        return size;
    }

    public long getTotalElements() {
        return totalElements;
    }

    public int getTotalPages() {
        return totalPages;
    }

    public ExecutionMetadata getExecutionMetadata() {
        return executionMetadata;
    }

    public static <T> PageResponse<T> from(PageResult<T> result, ExecutionMetadata metadata) {
        return new PageResponse<>(
                result.getContent(),
                result.getPage(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                metadata
        );
    }

    public static <T> PageResponse<T> empty(PageRequest request, ExecutionMetadata metadata) {
        return new PageResponse<>(Collections.emptyList(), request.getPage(), request.getSize(), 0, 0, metadata);
    }

    public boolean hasNext() {
        return page < totalPages - 1;
    }

    public boolean isHasNext() {
        return hasNext();
    }

    public boolean hasPrevious() {
        return page > 0;
    }

    public boolean isHasPrevious() {
        return hasPrevious();
    }

    public boolean isEmpty() {
        return content.isEmpty();
    }
}
