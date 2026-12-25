package com.ecommerce.platform.data.filter;

import java.util.Collections;
import java.util.Map;
import java.util.Objects;

/**
 * Output of the FilterEngine compilation process, containing parameterized SQL and bound values.
 */
public record FilterResult(
        String sql,
        Map<String, Object> parameters
) {
    public FilterResult {
        Objects.requireNonNull(sql, "SQL expression must not be null");
        parameters = parameters != null ? Collections.unmodifiableMap(parameters) : Collections.emptyMap();
    }

    public static FilterResult empty() {
        return new FilterResult("", Collections.emptyMap());
    }

    public boolean hasFilters() {
        return !sql.isBlank();
    }

    public String whereClause() {
        if (sql.isBlank()) {
            return "";
        }
        return "WHERE " + sql;
    }
}
