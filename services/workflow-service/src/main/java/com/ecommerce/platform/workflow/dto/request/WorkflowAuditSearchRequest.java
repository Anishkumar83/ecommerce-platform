package com.ecommerce.platform.workflow.dto.request;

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
public class WorkflowAuditSearchRequest {
    private String instanceReferenceId;
    private Long workflowInstanceId;
    private String stateCode;
    private String eventCode;
    private String statusCode;
    private String performedBy;
    private String correlationId;
    
    @Builder.Default
    private int page = 0;
    
    @Builder.Default
    private int size = 50;
}
