package com.ecommerce.platform.workflow.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkflowInstanceDataResponse {
    private Long id;
    private String referenceId;
    private Long workflowInstanceId;
    private String stateCode;
    private Map<String, Object> data;
    private Long version;
    private String createdBy;
    private Instant createdAt;
    private Instant updatedAt;
}
