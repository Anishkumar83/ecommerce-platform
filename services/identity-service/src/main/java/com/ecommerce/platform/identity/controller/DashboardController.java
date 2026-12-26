package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.dto.response.DashboardStatsResponse;
import com.ecommerce.platform.identity.service.DashboardService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/dashboard")
@Setter
@NoArgsConstructor
public class DashboardController {

    private DashboardService dashboardService;

    @PostMapping("/stats")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public ApiResponse<DashboardStatsResponse> getStats() {
        log.debug("REST /dashboard/stats called");
        DashboardStatsResponse stats = dashboardService.getStats();
        return ApiResponse.success(stats, "Dashboard statistics retrieved successfully");
    }
}
