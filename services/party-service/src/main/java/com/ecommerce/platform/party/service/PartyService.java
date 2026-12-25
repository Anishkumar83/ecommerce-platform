package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.CreatePartyRequest;
import com.ecommerce.platform.party.dto.request.PartyDetailRequest;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
import com.ecommerce.platform.party.dto.request.PartyStatusRequest;
import com.ecommerce.platform.party.dto.request.UpdatePartyRequest;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.dto.response.PartyStatsResponse;
import com.ecommerce.platform.party.dto.response.PartySummaryResponse;

public interface PartyService {

    PartyResponse createParty(CreatePartyRequest request);

    PartyResponse updateParty(UpdatePartyRequest request);

    PartyResponse updateStatus(PartyStatusRequest request);

    PartyResponse getPartyDetail(PartyDetailRequest request);

    PageResult<PartySummaryResponse> searchParties(PartySearchRequest request);

    PartyStatsResponse getPartyStats();
}
