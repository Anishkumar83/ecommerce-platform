package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.security.PartyAccess;
import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.PartyAuditSearchRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.party.dto.response.PartyAuditResponse;
import com.ecommerce.platform.party.service.PartyAuditService;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/party/audit")
@Setter
@NoArgsConstructor
public class PartyAuditController {

    private PartyAuditService partyAuditService;
    private PartyAccess partyAccess;

    @PostMapping("/search")
    @RequiresPermission("PARTY_READ")
    public ApiResponse<PageDto<PartyAuditResponse>> searchAudit(@RequestBody(required = false) PartyAuditSearchRequest request) {
        PartyAuditSearchRequest searchReq = request != null ? request : new PartyAuditSearchRequest();
        log.debug("REST POST /api/v1/party/audit/search: page={}, size={}", searchReq.getPage(), searchReq.getSize());
        partyAccess.requireParty(searchReq.getPartyReferenceId());
        PageResult<PartyAuditResponse> result = partyAuditService.searchAudit(searchReq);
        return ApiResponse.success(PageDto.from(result), "Audit logs retrieved successfully");
    }
}
