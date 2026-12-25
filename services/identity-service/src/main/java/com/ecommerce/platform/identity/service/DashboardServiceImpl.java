package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.identity.dto.response.DashboardStatsResponse;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Setter
@NoArgsConstructor
public class DashboardServiceImpl implements DashboardService {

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

        return DashboardStatsResponse.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .totalRoles(totalRoles)
                .totalPermissions(totalPermissions)
                .activeSessions(activeSessions)
                .build();
    }
}
