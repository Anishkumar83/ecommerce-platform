package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.workflow.repository.ActivityQueries;
import com.ecommerce.platform.web.activity.ActivityPage;
import com.ecommerce.platform.web.activity.ActivityReader;
import com.ecommerce.platform.web.activity.ActivityRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.security.RequiresPermission;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** What people did in workflows. Steps the engine takes by itself are left out. */
@RestController
@RequestMapping("/api/v1/workflow/activity")
@Setter
@NoArgsConstructor
public class ActivityController {

    private ActivityReader activityReader;

    @PostMapping("/search")
    @RequiresPermission("ACTIVITY_READ")
    public ApiResponse<ActivityPage> search(@RequestBody ActivityRequest request) {
        return ApiResponse.success(activityReader.read(ActivityQueries.ALL, request), "Activities retrieved");
    }
}
