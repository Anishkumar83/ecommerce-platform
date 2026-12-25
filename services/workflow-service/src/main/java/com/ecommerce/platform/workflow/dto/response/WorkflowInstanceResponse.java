package com.ecommerce.platform.workflow.dto.response;

import com.ecommerce.platform.workflow.model.config.ActionConfig;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkflowInstanceResponse {
    private Long id;
    private String referenceId;
    private Long workflowDefinitionId;
    private String workflowCode;
    private Long workflowVersion;
    private String businessReferenceId;
    private String businessType;
    private String currentState;
    private String statusCode;
    private String activeCode;
    private String startedBy;
    private Instant startedAt;
    private Instant lastActivityAt;
    private Instant completedAt;
    private String correlationId;
    private Long version;
    private Instant createdAt;
    private Instant updatedAt;

    // Runtime context for current state
    private StateConfig currentStateConfig;
    private List<ActionConfig> availableActions;
    private Map<String, Object> currentStateData;
    private Map<String, Object> accumulatedData;
    private List<WorkflowInstanceAuditResponse> recentAudit;

    // Lifecycle indicators
    @Builder.Default
    private Boolean created = false;
    @Builder.Default
    private Boolean resumed = false;
}
