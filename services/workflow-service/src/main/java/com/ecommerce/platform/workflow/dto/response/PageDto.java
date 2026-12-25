package com.ecommerce.platform.workflow.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Collections;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PageDto<T> {
    private List<T> items;
    private int pageNumber;
    private int pageSize;
    private long totalElements;
    private int totalPages;
    private boolean hasNext;
    private boolean hasPrevious;

    @JsonProperty("content")
    public List<T> getContent() {
        return items != null ? items : Collections.emptyList();
    }

    public static <T> PageDto<T> of(List<T> items, int pageNumber, int pageSize, long totalElements, int totalPages) {
        return PageDto.<T>builder()
                .items(items != null ? items : Collections.emptyList())
                .pageNumber(pageNumber)
                .pageSize(pageSize)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .hasNext(pageNumber < totalPages - 1)
                .hasPrevious(pageNumber > 0)
                .build();
    }

    public static <T> PageDto<T> from(com.ecommerce.platform.data.pagination.PageResult<T> pageResult) {
        return PageDto.of(
                pageResult.getContent(),
                pageResult.getPage(),
                pageResult.getSize(),
                pageResult.getTotalElements(),
                pageResult.getTotalPages()
        );
    }
}
