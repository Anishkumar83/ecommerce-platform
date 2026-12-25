package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.dto.request.PartyContactSearchRequest;

import java.util.List;
import java.util.Optional;

public interface PartyContactRepository {

    PartyContact save(PartyContact contact);

    int update(PartyContact contact);

    int resetPrimaryForType(Long partyId, String contactType);

    int delete(Long id, Long expectedVersion);

    Optional<PartyContact> findById(Long id);

    Optional<PartyContact> findByReferenceId(String referenceId);

    List<PartyContact> findByPartyId(Long partyId);

    PageResult<PartyContact> search(PartyContactSearchRequest request, Long partyId);
}
