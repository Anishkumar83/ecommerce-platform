package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.CreatePartyRequest;
import com.ecommerce.platform.party.dto.request.PartyDetailRequest;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
import com.ecommerce.platform.party.dto.request.PartyStatusRequest;
import com.ecommerce.platform.party.dto.request.UpdatePartyRequest;
import com.ecommerce.platform.party.dto.response.ApiResponse;
import com.ecommerce.platform.party.dto.response.PageDto;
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

    @PostMapping("/create")
    public ApiResponse<PartyResponse> createParty(@Valid @RequestBody CreatePartyRequest request) {
        log.info("REST POST /api/v1/party/create: name='{}'", request.getDisplayName());
        PartyResponse response = partyService.createParty(request);
        return ApiResponse.success(response, "Party created successfully");
    }

    @PostMapping("/update")
    public ApiResponse<PartyResponse> updateParty(@Valid @RequestBody UpdatePartyRequest request) {
        log.info("REST POST /api/v1/party/update: ref='{}'", request.getReferenceId());
        PartyResponse response = partyService.updateParty(request);
        return ApiResponse.success(response, "Party updated successfully");
    }

    @PostMapping("/status")
    public ApiResponse<PartyResponse> updateStatus(@Valid @RequestBody PartyStatusRequest request) {
        log.info("REST POST /api/v1/party/status: ref='{}', status='{}'", request.getReferenceId(), request.getStatusCode());
        PartyResponse response = partyService.updateStatus(request);
        return ApiResponse.success(response, "Party status updated successfully");
    }

    @PostMapping("/detail")
    public ApiResponse<PartyResponse> getPartyDetail(@Valid @RequestBody PartyDetailRequest request) {
        log.debug("REST POST /api/v1/party/detail: ref='{}'", request.getReferenceId());
        PartyResponse response = partyService.getPartyDetail(request);
        return ApiResponse.success(response, "Party retrieved successfully");
    }

    @PostMapping("/search")
    public ApiResponse<PageDto<PartySummaryResponse>> searchParties(@RequestBody(required = false) PartySearchRequest request) {
        PartySearchRequest searchReq = request != null ? request : new PartySearchRequest();
        log.debug("REST POST /api/v1/party/search: page={}, size={}", searchReq.getPage(), searchReq.getSize());
        PageResult<PartySummaryResponse> result = partyService.searchParties(searchReq);
        return ApiResponse.success(PageDto.from(result), "Parties retrieved successfully");
    }

    @PostMapping("/stats")
    public ApiResponse<PartyStatsResponse> getPartyStats() {
        log.debug("REST POST /api/v1/party/stats");
        PartyStatsResponse response = partyService.getPartyStats();
        return ApiResponse.success(response, "Party stats retrieved successfully");
    }
}
