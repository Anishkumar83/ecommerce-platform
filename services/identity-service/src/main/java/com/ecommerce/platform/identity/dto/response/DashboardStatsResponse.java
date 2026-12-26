package com.ecommerce.platform.identity.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsResponse {
    private Long totalUsers;
    private Long activeUsers;
    private Long totalRoles;
    private Long totalPermissions;
    private Long activeSessions;
    /** The last 30 days, oldest first, with quiet days as zeros. */
    private List<DailyActivity> dailyActivity;
}
