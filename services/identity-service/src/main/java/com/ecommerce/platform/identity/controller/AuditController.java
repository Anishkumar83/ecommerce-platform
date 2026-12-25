package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.AuditSearchRequest;
import com.ecommerce.platform.identity.dto.response.AuditLogResponse;
import com.ecommerce.platform.identity.service.AuditService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/audit")
@Setter
@NoArgsConstructor
public class AuditController {

    private AuditService auditService;

    @PostMapping("/search")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    public ApiResponse<PageDto<AuditLogResponse>> searchAudit(@RequestBody(required = false) AuditSearchRequest request) {
        AuditSearchRequest effectiveRequest = request != null ? request : AuditSearchRequest.builder().build();
        log.debug("REST /audit/search called for userRef: {}", effectiveRequest.getUserReferenceId());
        PageResult<AuditLogResponse> pageResult = auditService.searchAudit(effectiveRequest);
        return ApiResponse.success(PageDto.from(pageResult), "Audit logs retrieved successfully");
    }
}
