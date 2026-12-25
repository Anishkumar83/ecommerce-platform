package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.CreatePartyRelationRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationDetailRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationSearchRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationStatusRequest;
import com.ecommerce.platform.party.dto.request.ValidatePartyRelationRequest;
import com.ecommerce.platform.party.dto.response.ApiResponse;
import com.ecommerce.platform.party.dto.response.PageDto;
import com.ecommerce.platform.party.dto.response.PartyRelationResponse;
import com.ecommerce.platform.party.service.PartyRelationService;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/party/relation")
@Setter
@NoArgsConstructor
public class PartyRelationController {

    private PartyRelationService partyRelationService;

    @PostMapping("/create")
    public ApiResponse<PartyRelationResponse> createRelation(@Valid @RequestBody CreatePartyRelationRequest request) {
        log.info("REST POST /api/v1/party/relation/create: from={}, to={}, rel={}",
                request.getFromPartyReferenceId(), request.getToPartyReferenceId(), request.getRelationCode());
        PartyRelationResponse response = partyRelationService.createRelation(request);
        return ApiResponse.success(response, "Relationship created successfully");
    }

    @PostMapping("/status")
    public ApiResponse<PartyRelationResponse> updateStatus(@Valid @RequestBody PartyRelationStatusRequest request) {
        log.info("REST POST /api/v1/party/relation/status: ref={}, status={}", request.getReferenceId(), request.getStatusCode());
        PartyRelationResponse response = partyRelationService.updateStatus(request);
        return ApiResponse.success(response, "Relationship status updated successfully");
    }

    @PostMapping("/detail")
    public ApiResponse<PartyRelationResponse> getDetail(@Valid @RequestBody PartyRelationDetailRequest request) {
        log.debug("REST POST /api/v1/party/relation/detail: ref={}", request.getReferenceId());
        PartyRelationResponse response = partyRelationService.getDetail(request);
        return ApiResponse.success(response, "Relationship retrieved successfully");
    }

    @PostMapping("/search")
    public ApiResponse<PageDto<PartyRelationResponse>> searchRelations(@RequestBody(required = false) PartyRelationSearchRequest request) {
        PartyRelationSearchRequest searchReq = request != null ? request : new PartyRelationSearchRequest();
        log.debug("REST POST /api/v1/party/relation/search: page={}, size={}", searchReq.getPage(), searchReq.getSize());
        PageResult<PartyRelationResponse> result = partyRelationService.searchRelations(searchReq);
        return ApiResponse.success(PageDto.from(result), "Relationships retrieved successfully");
    }

    @PostMapping("/validate")
    public ApiResponse<Map<String, Object>> validateRelation(@Valid @RequestBody ValidatePartyRelationRequest request) {
        log.debug("REST POST /api/v1/party/relation/validate: from={}, to={}", request.getFromPartyReferenceId(), request.getToPartyReferenceId());
        Map<String, Object> result = partyRelationService.validateRelation(request);
        return ApiResponse.success(result, "Relationship validation completed");
    }
}
