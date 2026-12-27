package com.ecommerce.platform.identity.service;

import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionSynchronization;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.dto.request.AssignUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.CreateUserRequest;
import com.ecommerce.platform.identity.dto.request.GetUserRolesRequest;
import com.ecommerce.platform.identity.dto.request.RevokeUserRoleRequest;
import com.ecommerce.platform.identity.dto.request.UpdateUserStatusRequest;
import com.ecommerce.platform.identity.dto.request.UserDetailRequest;
import com.ecommerce.platform.identity.dto.request.UserSearchRequest;
import com.ecommerce.platform.identity.dto.response.RoleResponse;
import com.ecommerce.platform.identity.dto.response.UserResponse;
import com.ecommerce.platform.identity.exception.BadRequestException;
import com.ecommerce.platform.identity.exception.OptimisticLockException;
import com.ecommerce.platform.identity.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.identity.exception.ResourceNotFoundException;
import com.ecommerce.platform.identity.repository.RoleRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Setter
@NoArgsConstructor
public class UserServiceImpl implements UserService {

    private UserRepository userRepository;
    private RoleRepository roleRepository;
    private RoleService roleService;
    private PasswordService passwordService;
    private AuditService auditService;

    @Override
    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        passwordService.validatePasswordPolicy(request.getPassword());
        return create(request.getUsername().trim().toLowerCase(), request.getEmail().trim().toLowerCase(),
                passwordService.hashPassword(request.getPassword()), request.isEmailVerified());
    }

    private static void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }

    private UserResponse create(String username, String email, String passwordHash, boolean emailVerified) {
        log.info("Creating user: username={}, email={}", username, email);

        if (userRepository.existsByUsername(username)) {
            log.warn("User creation rejected: username already exists: {}", username);
            throw new ResourceAlreadyExistsException("User", "username", username);
        }
        if (userRepository.existsByEmail(email)) {
            log.warn("User creation rejected: email already exists: {}", email);
            throw new ResourceAlreadyExistsException("User", "email", email);
        }

        IamUser user = IamUser.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.USER))
                .username(username)
                .email(email)
                .passwordHash(passwordHash)
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .emailVerified(emailVerified)
                .failedLoginCount(0)
                .version(0L)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        IamUser saved = userRepository.save(user);

        // Record initial password history
        passwordService.recordPasswordHistory(saved.getId(), passwordHash);

        if (auditService != null) {
            // The history is saved in a transaction of its own, which cannot see the user before this one is committed.
            afterCommit(() -> auditService.logAuthEvent(saved.getId(), saved.getReferenceId(), "CREATE_USER", "SUCCESS",
                    "SYSTEM", "SYSTEM", "User created: " + username));
        }

        return mapToResponse(saved, List.of());
    }

    @Override
    @Transactional(readOnly = true)
    public PageResult<UserResponse> searchUsers(UserSearchRequest request) {
        log.debug("Searching users: text='{}', status='{}', page={}, size={}",
                request.getSearchText(), request.getStatusCode(), request.getPage(), request.getSize());
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        PageResult<IamUser> users = userRepository.findAll(
                pageRequest,
                request.getSearchText(),
                request.getStatusCode(),
                request.getActiveCode(),
                request.getRoleCode()
        );

        return users.map(user -> {
            List<String> roles = roleRepository.findRolesByUserId(user.getId())
                    .stream()
                    .map(IamRole::getCode)
                    .collect(Collectors.toList());
            return mapToResponse(user, roles);
        });
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserDetail(UserDetailRequest request) {
        log.debug("Retrieving user details: refId={}, username={}, email={}",
                request.getReferenceId(), request.getUsername(), request.getEmail());
        IamUser user;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            user = userRepository.findByReferenceId(request.getReferenceId().trim())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "referenceId", request.getReferenceId()));
        } else if (request.getUsername() != null && !request.getUsername().isBlank()) {
            user = userRepository.findByUsername(request.getUsername().trim().toLowerCase())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "username", request.getUsername()));
        } else if (request.getEmail() != null && !request.getEmail().isBlank()) {
            user = userRepository.findByEmail(request.getEmail().trim().toLowerCase())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "email", request.getEmail()));
        } else {
            throw new BadRequestException("Either referenceId, username, or email must be provided");
        }

        List<String> roles = roleRepository.findRolesByUserId(user.getId())
                .stream()
                .map(IamRole::getCode)
                .collect(Collectors.toList());

        return mapToResponse(user, roles);
    }

    @Override
    @Transactional
    public UserResponse updateUserStatus(UpdateUserStatusRequest request) {
        log.info("Updating user status: refId={}, status={}, activeCode={}",
                request.getReferenceId(), request.getStatusCode(), request.getActiveCode());
        IamUser user = userRepository.findByReferenceId(request.getReferenceId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User", "referenceId", request.getReferenceId()));

        if (request.getExpectedVersion() != null && !request.getExpectedVersion().equals(user.getVersion())) {
            log.warn("Optimistic lock conflict updating user {}: expected version {}, actual version {}",
                    request.getReferenceId(), request.getExpectedVersion(), user.getVersion());
            throw new OptimisticLockException("Concurrent modification detected. Expected version: " +
                    request.getExpectedVersion() + ", actual version: " + user.getVersion());
        }

        user.setStatusCode(request.getStatusCode().trim().toUpperCase());
        if (request.getActiveCode() != null && !request.getActiveCode().isBlank()) {
            user.setActiveCode(request.getActiveCode().trim().toUpperCase());
        }

        userRepository.update(user);
        log.info("Successfully updated user status for refId: {}", request.getReferenceId());

        if (auditService != null) {
            auditService.logAuthEvent(user.getId(), user.getReferenceId(), "UPDATE_USER_STATUS", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Status updated to " + user.getStatusCode());
        }

        List<String> roles = roleRepository.findRolesByUserId(user.getId())
                .stream()
                .map(IamRole::getCode)
                .collect(Collectors.toList());

        return mapToResponse(user, roles);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoleResponse> getUserRoles(GetUserRolesRequest request) {
        log.debug("Fetching roles for user refId: {}", request.getUserReferenceId());
        if (roleService != null) {
            return roleService.getRolesForUserReferenceId(request.getUserReferenceId().trim());
        }
        return List.of();
    }

    @Override
    @Transactional
    public void registerCustomer(String confirmedEmail, String passwordHash) {
        UserResponse created = create(confirmedEmail, confirmedEmail, passwordHash, true);
        IamUser user = userRepository.findByReferenceId(created.getReferenceId()).orElseThrow();
        IamRole customer = roleRepository.findByCode("CUSTOMER")
                .orElseThrow(() -> new IllegalStateException("The CUSTOMER role is missing"));
        roleRepository.assignRoleToUser(user.getId(), customer.getId(), "SELF");
    }

    @Override
    @Transactional
    public void assignRoleToUser(AssignUserRoleRequest request, String assignedBy) {
        log.info("Assigning role {} to user refId: {}", request.getRoleCode(), request.getUserReferenceId());
        IamUser user = userRepository.findByReferenceId(request.getUserReferenceId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User", "referenceId", request.getUserReferenceId()));

        IamRole role = roleRepository.findByCode(request.getRoleCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Role", "code", request.getRoleCode()));

        roleRepository.assignRoleToUser(user.getId(), role.getId(), assignedBy != null ? assignedBy : "SYSTEM");
        log.info("Successfully assigned role {} to user {}", role.getCode(), user.getUsername());

        if (auditService != null) {
            auditService.logAuthEvent(user.getId(), user.getReferenceId(), "ASSIGN_USER_ROLE", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Assigned role " + role.getCode() + " to user " + user.getUsername());
        }
    }

    @Override
    @Transactional
    public void revokeRoleFromUser(RevokeUserRoleRequest request) {
        log.info("Revoking role {} from user refId: {}", request.getRoleCode(), request.getUserReferenceId());
        IamUser user = userRepository.findByReferenceId(request.getUserReferenceId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User", "referenceId", request.getUserReferenceId()));

        IamRole role = roleRepository.findByCode(request.getRoleCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Role", "code", request.getRoleCode()));

        roleRepository.revokeRoleFromUser(user.getId(), role.getId());
        log.info("Successfully revoked role {} from user {}", role.getCode(), user.getUsername());

        if (auditService != null) {
            auditService.logAuthEvent(user.getId(), user.getReferenceId(), "REVOKE_USER_ROLE", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Revoked role " + role.getCode() + " from user " + user.getUsername());
        }
    }

    private UserResponse mapToResponse(IamUser user, List<String> roles) {
        return UserResponse.builder()
                .referenceId(user.getReferenceId())
                .username(user.getUsername())
                .email(user.getEmail())
                .statusCode(user.getStatusCode())
                .activeCode(user.getActiveCode())
                .emailVerified(user.isEmailVerified())
                .lastLoginAt(user.getLastLoginAt())
                .failedLoginCount(user.getFailedLoginCount())
                .lockedUntil(user.getLockedUntil())
                .version(user.getVersion())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .roles(roles)
                .build();
    }
}
