package com.ecommerce.platform.party.client;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IdentityUserSummary {
    private Long id;
    private String referenceId;
    private String username;
    private String email;
    private String statusCode;
    private String activeCode;
    private boolean emailVerified;
}
