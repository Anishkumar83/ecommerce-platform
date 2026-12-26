package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.security.PartyAccess;
import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.CreatePartyRequest;
import com.ecommerce.platform.party.dto.request.PartyDetailRequest;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
import com.ecommerce.platform.party.dto.request.PartyStatusRequest;
import com.ecommerce.platform.party.dto.request.UpdatePartyRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.dto.response.PartyStatsResponse;
import com.ecommerce.platform.party.dto.response.PartySummaryResponse;
import com.ecommerce.platform.party.service.PartyService;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/party")
@Setter
@NoArgsConstructor
public class PartyController {

    private PartyService partyService;
    private PartyAccess partyAccess;

    @PostMapping("/create")
    @RequiresPermission({"PARTY_CREATE", "PARTY_ALL"})
    public ApiResponse<PartyResponse> createParty(@Valid @RequestBody CreatePartyRequest request) {
        log.info("REST POST /api/v1/party/create: name='{}'", request.getDisplayName());
        PartyResponse response = partyService.createParty(request);
        return ApiResponse.success(response, "Party created successfully");
    }

    @PostMapping("/update")
    @RequiresPermission("PARTY_UPDATE")
    public ApiResponse<PartyResponse> updateParty(@Valid @RequestBody UpdatePartyRequest request) {
        log.info("REST POST /api/v1/party/update: ref='{}'", request.getReferenceId());
        partyAccess.requireParty(request.getReferenceId());
        PartyResponse response = partyService.updateParty(request);
        return ApiResponse.success(response, "Party updated successfully");
    }

    @PostMapping("/status")
    @RequiresPermission({"PARTY_UPDATE", "PARTY_ALL"})
    public ApiResponse<PartyResponse> updateStatus(@Valid @RequestBody PartyStatusRequest request) {
        log.info("REST POST /api/v1/party/status: ref='{}', status='{}'", request.getReferenceId(), request.getStatusCode());
        PartyResponse response = partyService.updateStatus(request);
        return ApiResponse.success(response, "Party status updated successfully");
    }

    @PostMapping("/detail")
    @RequiresPermission("PARTY_READ")
    public ApiResponse<PartyResponse> getPartyDetail(@Valid @RequestBody PartyDetailRequest request) {
        log.debug("REST POST /api/v1/party/detail: ref='{}'", request.getReferenceId());
        partyAccess.requireParty(request.getReferenceId());
        PartyResponse response = partyService.getPartyDetail(request);
        return ApiResponse.success(response, "Party retrieved successfully");
    }

    @PostMapping("/search")
    @RequiresPermission("PARTY_READ")
    public ApiResponse<PageDto<PartySummaryResponse>> searchParties(@RequestBody(required = false) PartySearchRequest request) {
        PartySearchRequest searchReq = request != null ? request : new PartySearchRequest();
        log.debug("REST POST /api/v1/party/search: page={}, size={}", searchReq.getPage(), searchReq.getSize());
        searchReq.setLinkedUserReferenceId(partyAccess.limitedToUser());
        PageResult<PartySummaryResponse> result = partyService.searchParties(searchReq);
        return ApiResponse.success(PageDto.from(result), "Parties retrieved successfully");
    }

    @PostMapping("/stats")
    @RequiresPermission({"PARTY_READ", "PARTY_ALL"})
    public ApiResponse<PartyStatsResponse> getPartyStats() {
        log.debug("REST POST /api/v1/party/stats");
        PartyStatsResponse response = partyService.getPartyStats();
        return ApiResponse.success(response, "Party stats retrieved successfully");
    }
}
