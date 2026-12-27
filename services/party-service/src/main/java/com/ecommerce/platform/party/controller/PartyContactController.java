package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.security.PartyAccess;
import com.ecommerce.platform.web.security.RequiresPermission;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.DeletePartyContactRequest;
import com.ecommerce.platform.party.dto.request.PartyContactSearchRequest;
import com.ecommerce.platform.party.dto.request.SavePartyContactRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.party.dto.response.PartyContactResponse;
import com.ecommerce.platform.party.service.PartyContactService;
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
@RequestMapping("/api/v1/party/contact")
@Setter
@NoArgsConstructor
public class PartyContactController {

    private PartyContactService partyContactService;
    private PartyAccess partyAccess;

    @PostMapping("/save")
    @RequiresPermission("PARTY_UPDATE")
    public ApiResponse<PartyContactResponse> saveContact(@Valid @RequestBody SavePartyContactRequest request) {
        log.info("REST POST /api/v1/party/contact/save: party={}", request.getPartyReferenceId());
        partyAccess.requireParty(request.getPartyReferenceId());
        if (!partyAccess.isStaff()) {
            request.setIsVerified(null); // Only staff can vouch for a contact.
        }
        PartyContactResponse response = partyContactService.saveContact(request);
        return ApiResponse.success(response, "Contact saved successfully");
    }

    @PostMapping("/delete")
    @RequiresPermission("PARTY_UPDATE")
    public ApiResponse<Void> deleteContact(@Valid @RequestBody DeletePartyContactRequest request) {
        log.info("REST POST /api/v1/party/contact/delete: ref={}", request.getReferenceId());
        partyAccess.requireContact(request.getReferenceId());
        partyContactService.deleteContact(request);
        return ApiResponse.success(null, "Contact deleted successfully");
    }

    @PostMapping("/search")
    @RequiresPermission("PARTY_READ")
    public ApiResponse<PageDto<PartyContactResponse>> searchContacts(@Valid @RequestBody PartyContactSearchRequest request) {
        log.debug("REST POST /api/v1/party/contact/search: party={}", request.getPartyReferenceId());
        partyAccess.requireParty(request.getPartyReferenceId());
        PageResult<PartyContactResponse> result = partyContactService.searchPartyContacts(request);
        return ApiResponse.success(PageDto.from(result), "Contacts retrieved successfully");
    }
}
