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
public class IamPermission {
    private Long id;
    private String referenceId;
    private String permissionCode;
    private String permissionName;
    private String resourceCode;
    private String operationCode;
    private String description;
    private String statusCode;
    private String activeCode;
    private Long version;
    private Long createdBy;
    private Instant createdAt;
    private Long updatedBy;
    private Instant updatedAt;

    public String getCode() {
        return permissionCode;
    }

    public void setCode(String code) {
        this.permissionCode = code;
    }

    public String getName() {
        return permissionName;
    }

    public void setName(String name) {
        this.permissionName = name;
    }

    public String getResource() {
        return resourceCode;
    }

    public void setResource(String resource) {
        this.resourceCode = resource;
    }

    public String getAction() {
        return operationCode;
    }

    public void setAction(String action) {
        this.operationCode = action;
    }

    public static class IamPermissionBuilder {
        public IamPermissionBuilder code(String code) {
            this.permissionCode = code;
            return this;
        }

        public IamPermissionBuilder name(String name) {
            this.permissionName = name;
            return this;
        }

        public IamPermissionBuilder resource(String resource) {
            this.resourceCode = resource;
            return this;
        }

        public IamPermissionBuilder action(String action) {
            this.operationCode = action;
            return this;
        }
    }
}
