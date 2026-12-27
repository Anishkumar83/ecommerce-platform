package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.repository.ActivityQueries;
import com.ecommerce.platform.web.activity.ActivityPage;
import com.ecommerce.platform.web.activity.ActivityReader;
import com.ecommerce.platform.web.activity.ActivityRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** What people did with their accounts. */
@RestController
@RequestMapping("/api/v1/activity")
@Setter
@NoArgsConstructor
public class ActivityController {

    private ActivityReader activityReader;

    @PostMapping("/search")
    @PreAuthorize("hasAuthority('ACTIVITY_READ') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<ActivityPage> search(@RequestBody ActivityRequest request) {
        return ApiResponse.success(activityReader.read(ActivityQueries.ALL, request), "Activities retrieved");
    }
}
