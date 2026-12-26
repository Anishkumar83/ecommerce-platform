package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.RegisterCustomerRequest;
import com.ecommerce.platform.identity.dto.request.AssignUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.CreateUserRequest;
import com.ecommerce.platform.identity.dto.request.GetUserRolesRequest;
import com.ecommerce.platform.identity.dto.request.RevokeUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.UpdateUserStatusRequest;
import com.ecommerce.platform.identity.dto.request.UserDetailRequest;
import com.ecommerce.platform.identity.dto.request.UserSearchRequest;
import com.ecommerce.platform.identity.dto.response.RoleResponse;
import com.ecommerce.platform.identity.dto.response.UserResponse;

import java.util.List;

public interface UserService {
    UserResponse createUser(CreateUserRequest request);
    PageResult<UserResponse> searchUsers(UserSearchRequest request);
    UserResponse getUserDetail(UserDetailRequest request);
    UserResponse updateUserStatus(UpdateUserStatusRequest request);
    List<RoleResponse> getUserRoles(GetUserRolesRequest request);
    /** Creates an account that can only shop, with the email address as its username. */
    void registerCustomer(RegisterCustomerRequest request);

    void assignRoleToUser(AssignUserRoleRequest request, String assignedBy);
    void revokeRoleFromUser(RevokeUserRoleRequest request);
}
