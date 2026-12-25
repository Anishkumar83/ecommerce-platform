package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.DeletePartyContactRequest;
import com.ecommerce.platform.party.dto.request.PartyContactSearchRequest;
import com.ecommerce.platform.party.dto.request.SavePartyContactRequest;
import com.ecommerce.platform.party.dto.response.PartyContactResponse;

import java.util.List;

public interface PartyContactService {

    PartyContactResponse saveContact(SavePartyContactRequest request);

    void deleteContact(DeletePartyContactRequest request);

    List<PartyContactResponse> getPartyContacts(String partyReferenceId);

    PageResult<PartyContactResponse> searchPartyContacts(PartyContactSearchRequest request);
}
