package com.ecommerce.platform.identity.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IamUser {
    private Long id;
    private String referenceId;
    private String username;
    private String email;
    private String passwordHash;
    private String statusCode;
    private String activeCode;
    private boolean emailVerified;
    private Instant lastLoginAt;
    private int failedLoginCount;
    private Instant lockedUntil;
    private Long version;
    private Long createdBy;
    private Instant createdAt;
    private Long updatedBy;
    private Instant updatedAt;
}
