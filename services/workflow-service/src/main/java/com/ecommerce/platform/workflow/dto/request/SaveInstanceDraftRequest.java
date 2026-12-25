package com.ecommerce.platform.workflow.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaveInstanceDraftRequest {
    @NotBlank(message = "Instance reference ID is required")
    private String instanceReferenceId;

    private Map<String, Object> data;

    private String actor;
}
