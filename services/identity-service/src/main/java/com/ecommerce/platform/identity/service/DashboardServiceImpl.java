package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.identity.dto.response.DailyActivity;
import com.ecommerce.platform.identity.dto.response.DashboardStatsResponse;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Setter
@NoArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final String DAILY_ACTIVITY_SQL = """
            SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
                   (SELECT COUNT(*) FROM identity.iam_login_attempt a
                     WHERE a.attempted_at >= d.day AND a.attempted_at < d.day + INTERVAL '1 day'
                       AND a.result_code = 'SUCCESS') AS sign_ins,
                   (SELECT COUNT(*) FROM identity.iam_login_attempt a
                     WHERE a.attempted_at >= d.day AND a.attempted_at < d.day + INTERVAL '1 day'
                       AND a.result_code <> 'SUCCESS') AS failed_sign_ins,
                   (SELECT COUNT(*) FROM identity.iam_auth_audit e
                     WHERE e.created_at >= d.day AND e.created_at < d.day + INTERVAL '1 day'
                       AND e.event_code NOT IN ('LOGIN_SUCCESS', 'LOGOUT', 'LOGOUT_ALL_SESSIONS', 'REFRESH_TOKEN')) AS changes
              FROM generate_series((CURRENT_DATE - 29)::timestamp, CURRENT_DATE::timestamp, INTERVAL '1 day') AS d(day)
             ORDER BY d.day
            """;

    private JdbcQueryExecutor jdbcQueryExecutor;

    @Override
    @Transactional(readOnly = true)
    public DashboardStatsResponse getStats() {
        Long totalUsers = jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM identity.iam_user", (rs, rowNum) -> rs.getLong(1));
        Long activeUsers = jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM identity.iam_user WHERE status_code = 'ACTIVE'", (rs, rowNum) -> rs.getLong(1));
        Long totalRoles = jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM identity.iam_role", (rs, rowNum) -> rs.getLong(1));
        Long totalPermissions = jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM identity.iam_permission", (rs, rowNum) -> rs.getLong(1));
        Long activeSessions = jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM identity.iam_user_session WHERE status_code = 'ACTIVE' AND expires_at > CURRENT_TIMESTAMP",
                (rs, rowNum) -> rs.getLong(1));

        List<DailyActivity> dailyActivity = jdbcQueryExecutor.queryForList(DAILY_ACTIVITY_SQL,
                (rs, rowNum) -> new DailyActivity(rs.getString("day"), rs.getLong("sign_ins"),
                        rs.getLong("failed_sign_ins"), rs.getLong("changes")));

        return DashboardStatsResponse.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .totalRoles(totalRoles)
                .totalPermissions(totalPermissions)
                .activeSessions(activeSessions)
                .dailyActivity(dailyActivity)
                .build();
    }
}
