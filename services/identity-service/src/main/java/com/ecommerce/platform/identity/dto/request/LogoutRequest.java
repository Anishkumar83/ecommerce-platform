package com.ecommerce.platform.identity.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class LogoutRequest {

    @NotBlank(message = "Refresh token must not be blank")
    private String refreshToken;

    @Builder.Default
    private Boolean allSessions = Boolean.FALSE;

    public boolean isAllSessions() {
        return Boolean.TRUE.equals(allSessions);
    }
}
