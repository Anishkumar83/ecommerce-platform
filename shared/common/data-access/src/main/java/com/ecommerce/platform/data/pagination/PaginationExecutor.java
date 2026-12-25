package com.ecommerce.platform.data.pagination;

import org.springframework.jdbc.core.RowMapper;

import java.util.Map;

/**
 * Platform executor for executing dialect-aware, safe paginated queries.
 */
public interface PaginationExecutor {

    <T> PageResult<T> paginate(String baseSql, PageRequest pageRequest, RowMapper<T> rowMapper, Object... params);

    <T> PageResult<T> paginate(String baseSql, PageRequest pageRequest, Map<String, Object> namedParams, RowMapper<T> rowMapper);

    <T> PageResponse<T> paginateResponse(String baseSql, PageRequest pageRequest, RowMapper<T> rowMapper, Object... params);

    <T> PageResponse<T> paginateResponse(String baseSql, PageRequest pageRequest, Map<String, Object> namedParams, RowMapper<T> rowMapper);
}
