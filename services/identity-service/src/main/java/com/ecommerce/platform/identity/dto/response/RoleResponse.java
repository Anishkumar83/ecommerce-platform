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
public class RoleResponse {
    private String referenceId;
    private String roleCode;
    private String roleName;
    private String description;
    private String statusCode;
    private String activeCode;
    private Long version;
    private Instant createdAt;
    private List<String> permissions;
}
