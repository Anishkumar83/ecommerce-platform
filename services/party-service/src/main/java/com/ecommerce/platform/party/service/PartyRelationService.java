package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.CreatePartyRelationRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationDetailRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationSearchRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationStatusRequest;
import com.ecommerce.platform.party.dto.request.ValidatePartyRelationRequest;
import com.ecommerce.platform.party.dto.response.PartyRelationResponse;

import java.util.Map;

public interface PartyRelationService {

    PartyRelationResponse createRelation(CreatePartyRelationRequest request);

    PartyRelationResponse updateStatus(PartyRelationStatusRequest request);

    PartyRelationResponse getDetail(PartyRelationDetailRequest request);

    PageResult<PartyRelationResponse> searchRelations(PartyRelationSearchRequest request);

    Map<String, Object> validateRelation(ValidatePartyRelationRequest request);
}
