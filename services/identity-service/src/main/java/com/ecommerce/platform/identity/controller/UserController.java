package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.AssignUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.CreateUserRequest;
import com.ecommerce.platform.identity.dto.request.GetUserRolesRequest;
import com.ecommerce.platform.identity.dto.request.RevokeUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.UpdateUserStatusRequest;
import com.ecommerce.platform.identity.dto.request.UserDetailRequest;
import com.ecommerce.platform.identity.dto.request.UserSearchRequest;
import com.ecommerce.platform.identity.dto.response.ApiResponse;
import com.ecommerce.platform.identity.dto.response.PageDto;
import com.ecommerce.platform.identity.dto.response.RoleResponse;
import com.ecommerce.platform.identity.dto.response.UserResponse;
import com.ecommerce.platform.identity.service.UserService;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/users")
@Setter
@NoArgsConstructor
public class UserController {

    private UserService userService;

    @PostMapping("/create")
    @PreAuthorize("hasAuthority('USER_CREATE') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
        log.info("REST /users/create called for username: {}", request.getUsername());
        UserResponse response = userService.createUser(request);
        return ApiResponse.success(response, "User created successfully");
    }

    @PostMapping("/search")
    @PreAuthorize("hasAuthority('USER_READ') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<PageDto<UserResponse>> searchUsers(@Valid @RequestBody UserSearchRequest request) {
        log.debug("REST /users/search called: page={}, size={}", request.getPage(), request.getSize());
        PageResult<UserResponse> pageResult = userService.searchUsers(request);
        return ApiResponse.success(PageDto.from(pageResult), "Users retrieved successfully");
    }

    @PostMapping("/detail")
    @PreAuthorize("hasAuthority('USER_READ') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<UserResponse> getUserDetail(@Valid @RequestBody UserDetailRequest request) {
        log.debug("REST /users/detail called for refId: {}", request.getReferenceId());
        UserResponse response = userService.getUserDetail(request);
        return ApiResponse.success(response, "User detail retrieved successfully");
    }

    @PostMapping("/update-status")
    @PreAuthorize("hasAuthority('USER_UPDATE') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<UserResponse> updateUserStatus(@Valid @RequestBody UpdateUserStatusRequest request) {
        log.info("REST /users/update-status called for refId={}, status={}", request.getReferenceId(), request.getStatusCode());
        UserResponse response = userService.updateUserStatus(request);
        return ApiResponse.success(response, "User status updated successfully");
    }

    @PostMapping("/roles")
    @PreAuthorize("hasAuthority('ROLE_READ') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<List<RoleResponse>> getUserRoles(@Valid @RequestBody GetUserRolesRequest request) {
        log.debug("REST /users/roles called for refId: {}", request.getUserReferenceId());
        List<RoleResponse> response = userService.getUserRoles(request);
        return ApiResponse.success(response, "User roles retrieved successfully");
    }

    @PostMapping("/assign-role")
    @PreAuthorize("hasAuthority('ROLE_ASSIGN') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<Void> assignRole(@Valid @RequestBody AssignUserRoleRequest request, Authentication authentication) {
        log.info("REST /users/assign-role called: role={}, userRefId={}", request.getRoleCode(), request.getUserReferenceId());
        String assignedBy = authentication != null ? authentication.getName() : "SYSTEM";
        userService.assignRoleToUser(request, assignedBy);
        return ApiResponse.success(null, "Role assigned successfully");
    }

    @PostMapping("/revoke-role")
    @PreAuthorize("hasAuthority('ROLE_REVOKE') or hasRole('PLATFORM_ADMIN')")
    public ApiResponse<Void> revokeRole(@Valid @RequestBody RevokeUserRoleRequest request) {
        log.info("REST /users/revoke-role called: role={}, userRefId={}", request.getRoleCode(), request.getUserReferenceId());
        userService.revokeRoleFromUser(request);
        return ApiResponse.success(null, "Role revoked successfully");
    }
}
