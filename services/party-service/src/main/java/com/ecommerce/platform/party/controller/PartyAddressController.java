package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.security.PartyAccess;
import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.DeletePartyAddressRequest;
import com.ecommerce.platform.party.dto.request.PartyAddressSearchRequest;
import com.ecommerce.platform.party.dto.request.SavePartyAddressRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.party.dto.response.PartyAddressResponse;
import com.ecommerce.platform.party.service.PartyAddressService;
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
@RequestMapping("/api/v1/party/address")
@Setter
@NoArgsConstructor
public class PartyAddressController {

    private PartyAddressService partyAddressService;
    private PartyAccess partyAccess;

    @PostMapping("/save")
    @RequiresPermission("PARTY_UPDATE")
    public ApiResponse<PartyAddressResponse> saveAddress(@Valid @RequestBody SavePartyAddressRequest request) {
        log.info("REST POST /api/v1/party/address/save: party={}", request.getPartyReferenceId());
        partyAccess.requireParty(request.getPartyReferenceId());
        PartyAddressResponse response = partyAddressService.saveAddress(request);
        return ApiResponse.success(response, "Address saved successfully");
    }

    @PostMapping("/delete")
    @RequiresPermission("PARTY_UPDATE")
    public ApiResponse<Void> deleteAddress(@Valid @RequestBody DeletePartyAddressRequest request) {
        log.info("REST POST /api/v1/party/address/delete: ref={}", request.getReferenceId());
        partyAccess.requireAddress(request.getReferenceId());
        partyAddressService.deleteAddress(request);
        return ApiResponse.success(null, "Address deleted successfully");
    }

    @PostMapping("/search")
    @RequiresPermission("PARTY_READ")
    public ApiResponse<PageDto<PartyAddressResponse>> searchAddresses(@Valid @RequestBody PartyAddressSearchRequest request) {
        log.debug("REST POST /api/v1/party/address/search: party={}", request.getPartyReferenceId());
        partyAccess.requireParty(request.getPartyReferenceId());
        PageResult<PartyAddressResponse> result = partyAddressService.searchPartyAddresses(request);
        return ApiResponse.success(PageDto.from(result), "Addresses retrieved successfully");
    }
}
