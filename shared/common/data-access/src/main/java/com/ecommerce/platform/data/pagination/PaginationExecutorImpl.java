package com.ecommerce.platform.data.pagination;

import com.ecommerce.platform.data.api.ExecutionMetadata;
import com.ecommerce.platform.data.api.QueryRequest;
import com.ecommerce.platform.data.dialect.DatabaseDialect;
import com.ecommerce.platform.data.exception.DataAccessPaginationException;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.RowMapper;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Production implementation of {@link PaginationExecutor}.
 */
@Slf4j
public class PaginationExecutorImpl implements PaginationExecutor {

    public static final int DEFAULT_MAX_PAGE_SIZE = 100;
    private static final Pattern SAFE_SORT_PROPERTY = Pattern.compile("^[a-zA-Z_][a-zA-Z0-9_]*(\\.[a-zA-Z_][a-zA-Z0-9_]*)?$");

    private final JdbcQueryExecutor queryExecutor;
    private final DatabaseDialect dialect;
    private final int maxPageSize;

    public PaginationExecutorImpl(JdbcQueryExecutor queryExecutor, DatabaseDialect dialect) {
        this(queryExecutor, dialect, DEFAULT_MAX_PAGE_SIZE);
    }

    public PaginationExecutorImpl(JdbcQueryExecutor queryExecutor, DatabaseDialect dialect, int maxPageSize) {
        this.queryExecutor = Objects.requireNonNull(queryExecutor, "JdbcQueryExecutor must not be null");
        this.dialect = Objects.requireNonNull(dialect, "DatabaseDialect must not be null");
        this.maxPageSize = maxPageSize > 0 ? maxPageSize : DEFAULT_MAX_PAGE_SIZE;
    }

    @Override
    public <T> PageResult<T> paginate(String baseSql, PageRequest pageRequest, RowMapper<T> rowMapper, Object... params) {
        Objects.requireNonNull(baseSql, "baseSql must not be null");
        Objects.requireNonNull(pageRequest, "pageRequest must not be null");
        Objects.requireNonNull(rowMapper, "rowMapper must not be null");

        validatePageRequest(pageRequest);

        // 1. Total count query
        String countSql = dialect.countQuery(baseSql);
        Long totalCount = queryExecutor.queryForObject(
                QueryRequest.<Long>builder()
                        .sql(countSql)
                        .params(params)
                        .rowMapper((rs, n) -> rs.getLong(1))
                        .build()
        );

        long total = totalCount != null ? totalCount : 0L;
        if (total == 0) {
            return PageResult.empty(pageRequest);
        }

        // 2. Build sorted SQL
        String sortedSql = applySorting(baseSql, pageRequest.getSort());

        // 3. Apply dialect pagination
        String paginatedSql = dialect.paginate(sortedSql, pageRequest.getOffset(), pageRequest.getSize());

        // 4. Execute data query
        List<T> content = queryExecutor.query(
                QueryRequest.<T>builder()
                        .sql(paginatedSql)
                        .params(params)
                        .rowMapper(rowMapper)
                        .build()
        );

        return PageResult.of(content, pageRequest, total);
    }

    @Override
    public <T> PageResult<T> paginate(String baseSql, PageRequest pageRequest, Map<String, Object> namedParams, RowMapper<T> rowMapper) {
        Objects.requireNonNull(baseSql, "baseSql must not be null");
        Objects.requireNonNull(pageRequest, "pageRequest must not be null");
        Objects.requireNonNull(rowMapper, "rowMapper must not be null");

        validatePageRequest(pageRequest);

        // 1. Total count query
        String countSql = dialect.countQuery(baseSql);
        Long totalCount = queryExecutor.queryForObject(
                QueryRequest.<Long>builder()
                        .sql(countSql)
                        .namedParameters(namedParams)
                        .rowMapper((rs, n) -> rs.getLong(1))
                        .build()
        );

        long total = totalCount != null ? totalCount : 0L;
        if (total == 0) {
            return PageResult.empty(pageRequest);
        }

        // 2. Build sorted SQL
        String sortedSql = applySorting(baseSql, pageRequest.getSort());

        // 3. Apply dialect pagination
        String paginatedSql = dialect.paginate(sortedSql, pageRequest.getOffset(), pageRequest.getSize());

        // 4. Execute data query
        List<T> content = queryExecutor.query(
                QueryRequest.<T>builder()
                        .sql(paginatedSql)
                        .namedParameters(namedParams)
                        .rowMapper(rowMapper)
                        .build()
        );

        return PageResult.of(content, pageRequest, total);
    }

    @Override
    public <T> PageResponse<T> paginateResponse(String baseSql, PageRequest pageRequest, RowMapper<T> rowMapper, Object... params) {
        PageResult<T> result = paginate(baseSql, pageRequest, rowMapper, params);
        ExecutionMetadata metadata = ExecutionMetadata.builder()
                .operationType("PAGINATION")
                .databaseType(dialect.getDatabaseProductName())
                .affectedRows(result.getContent().size())
                .build();
        return PageResponse.from(result, metadata);
    }

    @Override
    public <T> PageResponse<T> paginateResponse(String baseSql, PageRequest pageRequest, Map<String, Object> namedParams, RowMapper<T> rowMapper) {
        PageResult<T> result = paginate(baseSql, pageRequest, namedParams, rowMapper);
        ExecutionMetadata metadata = ExecutionMetadata.builder()
                .operationType("PAGINATION")
                .databaseType(dialect.getDatabaseProductName())
                .affectedRows(result.getContent().size())
                .build();
        return PageResponse.from(result, metadata);
    }

    private void validatePageRequest(PageRequest pageRequest) {
        if (pageRequest.getPage() < 0) {
            throw new DataAccessPaginationException("Page index cannot be negative: " + pageRequest.getPage());
        }
        if (pageRequest.getSize() <= 0) {
            throw new DataAccessPaginationException("Page size must be greater than zero: " + pageRequest.getSize());
        }
        if (pageRequest.getSize() > maxPageSize) {
            throw new DataAccessPaginationException("Requested page size " + pageRequest.getSize() +
                    " exceeds configured maximum page size: " + maxPageSize);
        }
    }

    private String applySorting(String baseSql, List<SortOrder> sortOrders) {
        if (sortOrders == null || sortOrders.isEmpty()) {
            return baseSql;
        }

        StringBuilder sb = new StringBuilder(baseSql.stripTrailing());
        if (!baseSql.toUpperCase().contains("ORDER BY")) {
            sb.append(" ORDER BY ");
        } else {
            sb.append(", ");
        }

        for (int i = 0; i < sortOrders.size(); i++) {
            SortOrder sort = sortOrders.get(i);
            String property = sort.property();
            if (!SAFE_SORT_PROPERTY.matcher(property).matches()) {
                throw new DataAccessPaginationException("Invalid sort property: " + property);
            }

            sb.append(property).append(" ").append(sort.direction().name());
            if (sort.nullHandling() == SortOrder.NullHandling.NULLS_FIRST) {
                sb.append(" NULLS FIRST");
            } else if (sort.nullHandling() == SortOrder.NullHandling.NULLS_LAST) {
                sb.append(" NULLS LAST");
            }

            if (i < sortOrders.size() - 1) {
                sb.append(", ");
            }
        }

        return sb.toString();
    }
}
