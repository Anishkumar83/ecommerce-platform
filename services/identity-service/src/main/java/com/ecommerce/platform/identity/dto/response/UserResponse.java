package com.ecommerce.platform.identity.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {
    private String referenceId;
    private String username;
    private String email;
    private String statusCode;
    private String activeCode;
    private boolean emailVerified;
    private Instant lastLoginAt;
    private int failedLoginCount;
    private Instant lockedUntil;
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;
    private List<String> roles;
}
