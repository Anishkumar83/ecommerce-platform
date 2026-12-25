package com.ecommerce.platform.data.pagination;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

/**
 * Immutable pagination request specification.
 */
public final class PageRequest {

    private final int page;
    private final int size;
    private final List<SortOrder> sort;

    private PageRequest(int page, int size, List<SortOrder> sort) {
        if (page < 0) {
            throw new IllegalArgumentException("Page index must not be negative: " + page);
        }
        if (size <= 0) {
            throw new IllegalArgumentException("Page size must be greater than zero: " + size);
        }
        this.page = page;
        this.size = size;
        this.sort = sort != null ? Collections.unmodifiableList(new ArrayList<>(sort)) : Collections.emptyList();
    }

    public static PageRequest of(int page, int size) {
        return new PageRequest(page, size, Collections.emptyList());
    }

    public static PageRequest of(int page, int size, List<SortOrder> sort) {
        return new PageRequest(page, size, sort);
    }

    public static PageRequest of(int page, int size, SortOrder... sort) {
        return new PageRequest(page, size, sort != null ? List.of(sort) : Collections.emptyList());
    }

    public int getPage() {
        return page;
    }

    public int getSize() {
        return size;
    }

    public long getOffset() {
        return (long) page * (long) size;
    }

    public List<SortOrder> getSort() {
        return sort;
    }

    public boolean hasSort() {
        return !sort.isEmpty();
    }

    public PageRequest withPage(int page) {
        return new PageRequest(page, this.size, this.sort);
    }

    public PageRequest withSize(int size) {
        return new PageRequest(this.page, size, this.sort);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        PageRequest that = (PageRequest) o;
        return page == that.page && size == that.size && Objects.equals(sort, that.sort);
    }

    @Override
    public int hashCode() {
        return Objects.hash(page, size, sort);
    }

    @Override
    public String toString() {
        return "PageRequest{" +
                "page=" + page +
                ", size=" + size +
                ", sort=" + sort +
                '}';
    }
}
