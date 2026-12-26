package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.PartyUser;
import com.ecommerce.platform.party.dto.request.PartyUserSearchRequest;

import java.util.List;
import java.util.Optional;

public interface PartyUserRepository {

    PartyUser save(PartyUser partyUser);

    int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion);

    Optional<PartyUser> findById(Long id);

    Optional<PartyUser> findByReferenceId(String referenceId);

    Optional<PartyUser> findByPartyIdAndUserReferenceIdAndRelationCode(Long partyId, String userReferenceId, String relationCode);

    List<PartyUser> findByPartyId(Long partyId);

    List<PartyUser> findActiveByPartyId(Long partyId);

    /** Whether the login has an active link to the party. */
    boolean isLinked(String userReferenceId, String partyReferenceId);

    List<PartyUser> findByUserId(Long userId);

    PageResult<PartyUser> search(PartyUserSearchRequest request, Long partyId);
}
