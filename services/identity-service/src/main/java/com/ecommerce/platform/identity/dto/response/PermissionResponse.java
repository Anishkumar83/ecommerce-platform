package com.ecommerce.platform.identity.dto.response;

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
public class PermissionResponse {
    private String referenceId;
    private String permissionCode;
    private String permissionName;
    private String resourceCode;
    private String operationCode;
    private String description;
    private String statusCode;
    private String activeCode;
    private Long version;
    private Instant createdAt;
}
