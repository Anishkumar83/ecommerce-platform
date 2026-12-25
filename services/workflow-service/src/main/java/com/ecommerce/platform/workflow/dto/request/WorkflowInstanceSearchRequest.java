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
public class WorkflowInstanceSearchRequest {
    private String workflowCode;
    private String businessReferenceId;
    private String businessType;
    private String currentState;
    private String statusCode;
    private String activeCode;
    private String correlationId;
    
    @Builder.Default
    private int page = 0;
    
    @Builder.Default
    private int size = 20;
    
    @Builder.Default
    private String sortBy = "id";
    
    @Builder.Default
    private String sortDirection = "DESC";
}
