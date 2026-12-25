package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.AssociatePartyUserRequest;
import com.ecommerce.platform.party.dto.request.PartyUserSearchRequest;
import com.ecommerce.platform.party.dto.request.UnassociatePartyUserRequest;
import com.ecommerce.platform.party.dto.response.ApiResponse;
import com.ecommerce.platform.party.dto.response.PageDto;
import com.ecommerce.platform.party.dto.response.PartyUserResponse;
import com.ecommerce.platform.party.service.PartyUserService;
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
@RequestMapping("/api/v1/party/user")
@Setter
@NoArgsConstructor
public class PartyUserController {

    private PartyUserService partyUserService;

    @PostMapping("/associate")
    public ApiResponse<PartyUserResponse> associateUser(@Valid @RequestBody AssociatePartyUserRequest request) {
        log.info("REST POST /api/v1/party/user/associate: party={}, user={}, rel={}",
                request.getPartyReferenceId(), request.getUserReferenceId(), request.getRelationCode());
        PartyUserResponse response = partyUserService.associateUser(request);
        return ApiResponse.success(response, "User associated successfully");
    }

    @PostMapping("/unassociate")
    public ApiResponse<PartyUserResponse> unassociateUser(@Valid @RequestBody UnassociatePartyUserRequest request) {
        log.info("REST POST /api/v1/party/user/unassociate: party={}, user={}",
                request.getPartyReferenceId(), request.getUserReferenceId());
        PartyUserResponse response = partyUserService.unassociateUser(request);
        return ApiResponse.success(response, "User unassociated successfully");
    }

    @PostMapping("/search")
    public ApiResponse<PageDto<PartyUserResponse>> searchPartyUsers(@RequestBody(required = false) PartyUserSearchRequest request) {
        PartyUserSearchRequest searchReq = request != null ? request : new PartyUserSearchRequest();
        log.debug("REST POST /api/v1/party/user/search: page={}, size={}", searchReq.getPage(), searchReq.getSize());
        PageResult<PartyUserResponse> result = partyUserService.searchPartyUsers(searchReq);
        return ApiResponse.success(PageDto.from(result), "Party users retrieved successfully");
    }
}
