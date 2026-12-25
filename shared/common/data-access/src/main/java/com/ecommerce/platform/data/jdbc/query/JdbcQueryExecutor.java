package com.ecommerce.platform.data.jdbc.query;

import com.ecommerce.platform.data.api.QueryRequest;
import com.ecommerce.platform.data.api.QueryResponse;
import org.springframework.jdbc.core.RowMapper;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * High-performance, safe query executor abstraction.
 * Encapsulates positional and named parameter queries, row mapping, cardinality validation,
 * DTO-first responses, and observability.
 */
public interface JdbcQueryExecutor {

    <T> List<T> query(QueryRequest<T> request);

    <T> QueryResponse<T> queryForResponse(QueryRequest<T> request);

    <T> Optional<T> queryForOptional(QueryRequest<T> request);

    <T> T queryForObject(QueryRequest<T> request);

    // Convenience positional query overloads
    <T> List<T> queryForList(String sql, RowMapper<T> mapper, Object... params);

    <T> Optional<T> queryForOptional(String sql, RowMapper<T> mapper, Object... params);

    <T> T queryForObject(String sql, RowMapper<T> mapper, Object... params);

    // Convenience named query overloads
    <T> List<T> queryForList(String sql, Map<String, Object> params, RowMapper<T> mapper);

    <T> Optional<T> queryForOptional(String sql, Map<String, Object> params, RowMapper<T> mapper);

    <T> T queryForObject(String sql, Map<String, Object> params, RowMapper<T> mapper);

    // Raw Map queries
    List<Map<String, Object>> queryForList(String sql, Object... params);

    List<Map<String, Object>> queryForList(String sql, Map<String, Object> params);

    Map<String, Object> queryForMap(String sql, Object... params);

    Map<String, Object> queryForMap(QueryRequest<?> request);
}
