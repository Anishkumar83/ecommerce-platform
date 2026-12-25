package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.AssociatePartyUserRequest;
import com.ecommerce.platform.party.dto.request.PartyUserSearchRequest;
import com.ecommerce.platform.party.dto.request.UnassociatePartyUserRequest;
import com.ecommerce.platform.party.dto.response.PartyUserResponse;

import java.util.List;

public interface PartyUserService {

    PartyUserResponse associateUser(AssociatePartyUserRequest request);

    PartyUserResponse unassociateUser(UnassociatePartyUserRequest request);

    List<PartyUserResponse> getPartyUsers(String partyReferenceId);

    PageResult<PartyUserResponse> searchPartyUsers(PartyUserSearchRequest request);
}
