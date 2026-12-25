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
public class UpdateUserStatusRequest {

    @NotBlank(message = "User referenceId must not be blank")
    private String referenceId;

    @NotBlank(message = "Status code must not be blank")
    private String statusCode;

    private String activeCode;
    private Long expectedVersion;
}
