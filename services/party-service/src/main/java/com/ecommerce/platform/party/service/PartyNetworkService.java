package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.dto.network.OnboardPartyRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailResponse;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchResponse;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationRequest;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationResponse;
import com.ecommerce.platform.party.dto.response.PartyResponse;

public interface PartyNetworkService {

    PartyNetworkSearchResponse searchNetwork(PartyNetworkSearchRequest request);

    PartyNetworkDetailResponse getNetworkDetail(PartyNetworkDetailRequest request);

    ValidateNetworkRelationResponse validateRelation(ValidateNetworkRelationRequest request);

    PartyResponse onboardParty(OnboardPartyRequest request);
}
