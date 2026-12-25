package com.ecommerce.platform.data.pagination;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.function.Function;

/**
 * Immutable paginated result container containing content and metadata.
 *
 * @param <T> Content element type
 */
public final class PageResult<T> {

    private final List<T> content;
    private final int page;
    private final int size;
    private final long totalElements;
    private final int totalPages;

    public PageResult(List<T> content, int page, int size, long totalElements) {
        this.content = content != null ? Collections.unmodifiableList(new ArrayList<>(content)) : Collections.emptyList();
        this.page = page;
        this.size = size > 0 ? size : 1;
        this.totalElements = Math.max(0, totalElements);
        this.totalPages = this.totalElements == 0 ? 0 : (int) Math.ceil((double) this.totalElements / (double) this.size);
    }

    public static <T> PageResult<T> empty(PageRequest request) {
        return new PageResult<>(Collections.emptyList(), request.getPage(), request.getSize(), 0);
    }

    public static <T> PageResult<T> of(List<T> content, PageRequest request, long totalElements) {
        return new PageResult<>(content, request.getPage(), request.getSize(), totalElements);
    }

    public List<T> getContent() {
        return content;
    }

    public int getPage() {
        return page;
    }

    public int getSize() {
        return size;
    }

    public long getTotalElements() {
        return totalElements;
    }

    public int getTotalPages() {
        return totalPages;
    }

    public int getNumberOfElements() {
        return content.size();
    }

    public boolean hasContent() {
        return !content.isEmpty();
    }

    public boolean isFirst() {
        return page == 0;
    }

    public boolean isLast() {
        return page >= Math.max(0, totalPages - 1);
    }

    public boolean hasNext() {
        return page < totalPages - 1;
    }

    public boolean hasPrevious() {
        return page > 0;
    }

    public <U> PageResult<U> map(Function<? super T, ? extends U> converter) {
        Objects.requireNonNull(converter, "Converter function must not be null");
        List<U> mapped = new ArrayList<>(content.size());
        for (T item : content) {
            mapped.add(converter.apply(item));
        }
        return new PageResult<>(mapped, page, size, totalElements);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        PageResult<?> that = (PageResult<?>) o;
        return page == that.page && size == that.size && totalElements == that.totalElements && Objects.equals(content, that.content);
    }

    @Override
    public int hashCode() {
        return Objects.hash(content, page, size, totalElements);
    }

    @Override
    public String toString() {
        return "PageResult{" +
                "page=" + page +
                ", size=" + size +
                ", totalElements=" + totalElements +
                ", totalPages=" + totalPages +
                ", contentSize=" + content.size() +
                '}';
    }
}
