package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.DeletePartyAddressRequest;
import com.ecommerce.platform.party.dto.request.PartyAddressSearchRequest;
import com.ecommerce.platform.party.dto.request.SavePartyAddressRequest;
import com.ecommerce.platform.party.dto.response.PartyAddressResponse;

import java.util.List;

public interface PartyAddressService {

    PartyAddressResponse saveAddress(SavePartyAddressRequest request);

    void deleteAddress(DeletePartyAddressRequest request);

    List<PartyAddressResponse> getPartyAddresses(String partyReferenceId);

    PageResult<PartyAddressResponse> searchPartyAddresses(PartyAddressSearchRequest request);
}
