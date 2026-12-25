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
public class IamRole {
    private Long id;
    private String referenceId;
    private String roleCode;
    private String roleName;
    private String description;
    private String statusCode;
    private String activeCode;
    private Long version;
    private Long createdBy;
    private Instant createdAt;
    private Long updatedBy;
    private Instant updatedAt;

    public String getCode() {
        return roleCode;
    }

    public void setCode(String code) {
        this.roleCode = code;
    }

    public String getName() {
        return roleName;
    }

    public void setName(String name) {
        this.roleName = name;
    }

    public static class IamRoleBuilder {
        public IamRoleBuilder code(String code) {
            this.roleCode = code;
            return this;
        }

        public IamRoleBuilder name(String name) {
            this.roleName = name;
            return this;
        }
    }
}
