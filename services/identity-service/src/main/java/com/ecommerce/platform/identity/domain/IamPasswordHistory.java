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
public class IamPasswordHistory {
    private Long id;
    private String referenceId;
    private Long userId;
    private String passwordHash;
    private Instant createdAt;
    private Long createdBy;
}
