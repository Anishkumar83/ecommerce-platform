package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.security.PartyAccess;
import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.party.dto.network.OnboardPartyRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailResponse;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchResponse;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationRequest;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationResponse;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.service.PartyNetworkService;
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
public class PartyNetworkController {

    private PartyNetworkService partyNetworkService;
    private PartyAccess partyAccess;

    @PostMapping("/network/search")
    @RequiresPermission("NETWORK_READ")
    public ApiResponse<PartyNetworkSearchResponse> searchNetwork(@RequestBody(required = false) PartyNetworkSearchRequest request) {
        PartyNetworkSearchRequest req = request != null ? request : new PartyNetworkSearchRequest();
        log.info("REST POST /api/v1/party/network/search: pivot={}, depth={}", req.getPartyReferenceId(), req.getDepth());
        partyAccess.requireParty(req.getPartyReferenceId());
        if (!partyAccess.isStaff()) {
            req.setDepth(1); // Direct connections only: further out is other people's business.
        }
        PartyNetworkSearchResponse response = partyNetworkService.searchNetwork(req);
        return ApiResponse.success(response, "Network topology retrieved successfully");
    }

    @PostMapping("/network/detail")
    @RequiresPermission("NETWORK_READ")
    public ApiResponse<PartyNetworkDetailResponse> getNetworkDetail(@Valid @RequestBody PartyNetworkDetailRequest request) {
        log.info("REST POST /api/v1/party/network/detail: ref={}", request.getPartyReferenceId());
        partyAccess.requireParty(request.getPartyReferenceId());
        PartyNetworkDetailResponse response = partyNetworkService.getNetworkDetail(request);
        return ApiResponse.success(response, "Party network detail retrieved successfully");
    }

    @PostMapping("/network/validate")
    @RequiresPermission("PARTY_RELATION_CREATE")
    public ApiResponse<ValidateNetworkRelationResponse> validateRelation(@Valid @RequestBody ValidateNetworkRelationRequest request) {
        log.info("REST POST /api/v1/party/network/validate: {} ({}) -> {} ({}) via {}",
                request.getFromPartyReferenceId(), request.getFromRoleCode(),
                request.getToPartyReferenceId(), request.getToRoleCode(),
                request.getRelationCode());
        partyAccess.requireParty(request.getFromPartyReferenceId());
        ValidateNetworkRelationResponse response = partyNetworkService.validateRelation(request);
        return ApiResponse.success(response, "Relationship validation evaluated successfully");
    }

    @PostMapping("/onboard")
    @RequiresPermission({"PARTY_CREATE", "PARTY_ALL"})
    public ApiResponse<PartyResponse> onboardParty(@Valid @RequestBody OnboardPartyRequest request) {
        log.info("REST POST /api/v1/party/onboard: name={}, role={}", request.getPartyName(), request.getRoleCode());
        PartyResponse response = partyNetworkService.onboardParty(request);
        return ApiResponse.success(response, "Party onboarded into ecosystem successfully");
    }
}
