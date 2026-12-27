package com.ecommerce.platform.web.activity;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Filters and pages what a service selects as its activities. */
@Setter
@NoArgsConstructor
public class ActivityReader {

    private static final RowMapper<Activity> ROW_MAPPER = (rs, rowNum) -> new Activity(rs.getString("key"), rs.getTimestamp("happened_at").toInstant(),
            rs.getString("kind"), rs.getString("event"), rs.getString("by_code"), rs.getString("actor"), rs.getString("actor_name"), rs.getString("actor_ref"),
            rs.getString("organization_ref"), rs.getString("organization_name"), rs.getString("subject_ref"), rs.getString("subject_name"), rs.getString("detail"));

    private JdbcQueryExecutor jdbcQueryExecutor;

    /**
     * @param activities a query of the service itself, never of the caller, with the columns key, happened_at, kind, event, by_code, actor,
     *                   actor_name, actor_ref, organization_ref, organization_name, subject_ref, subject_name and detail
     */
    public ActivityPage read(String activities, ActivityRequest request) {
        StringBuilder sql = new StringBuilder("SELECT * FROM (").append(activities).append(") a WHERE TRUE");
        List<Object> params = new ArrayList<>();
        equal("by_code", request.byCode(), sql, params);
        equal("kind", request.kindCode(), sql, params);
        equal("actor", request.actor(), sql, params);
        equal("organization_ref", request.organizationReferenceId(), sql, params);
        if (hasText(request.query())) {
            sql.append(" AND (actor ILIKE ? OR actor_name ILIKE ? OR organization_name ILIKE ? OR subject_name ILIKE ? OR subject_ref ILIKE ?)");
            params.addAll(Collections.nCopies(5, "%" + request.query().trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"));
        }
        if (request.before() != null && hasText(request.beforeKey())) {
            sql.append(" AND (happened_at, key) < (?, ?)");
            params.add(Timestamp.from(request.before()));
            params.add(request.beforeKey());
        } else if (request.before() != null) {
            sql.append(" AND happened_at < ?");
            params.add(Timestamp.from(request.before()));
        }
        sql.append(" ORDER BY happened_at DESC, key DESC LIMIT ").append(request.limit() + 1);
        List<Activity> found = jdbcQueryExecutor.queryForList(sql.toString(), ROW_MAPPER, params.toArray());
        return new ActivityPage(found.stream().limit(request.limit()).toList(), found.size() > request.limit());
    }

    private static void equal(String column, String value, StringBuilder sql, List<Object> params) {
        if (hasText(value)) {
            sql.append(" AND ").append(column).append(" = ?");
            params.add(value.trim());
        }
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
