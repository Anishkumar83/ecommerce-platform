package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.dto.request.PartyRelationSearchRequest;

import java.util.List;
import java.util.Optional;

public interface PartyRelationRepository {

    PartyRelation save(PartyRelation relation);

    int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion);

    int deactivate(Long id, Long expectedVersion);

    Optional<PartyRelation> findById(Long id);

    Optional<PartyRelation> findByReferenceId(String referenceId);

    Optional<PartyRelation> findActiveRelationship(Long fromPartyId, String fromRoleCode,
                                                   Long toPartyId, String toRoleCode,
                                                   String relationCode);

    List<PartyRelation> findByFromPartyId(Long fromPartyId);

    List<PartyRelation> findByToPartyId(Long toPartyId);

    PageResult<PartyRelation> search(PartyRelationSearchRequest request, Long partyId);
}
