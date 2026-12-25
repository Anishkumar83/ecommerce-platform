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
public class WorkflowInstanceDetailRequest {
    private String referenceId;
    private Long id;
    private String businessReferenceId;
    private String workflowCode;
}
