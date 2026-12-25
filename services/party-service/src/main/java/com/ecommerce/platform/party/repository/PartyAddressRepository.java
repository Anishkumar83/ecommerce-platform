package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.PartyAddress;
import com.ecommerce.platform.party.dto.request.PartyAddressSearchRequest;

import java.util.List;
import java.util.Optional;

public interface PartyAddressRepository {

    PartyAddress save(PartyAddress address);

    int update(PartyAddress address);

    int resetPrimaryForType(Long partyId, String addressType);

    int delete(Long id, Long expectedVersion);

    Optional<PartyAddress> findById(Long id);

    Optional<PartyAddress> findByReferenceId(String referenceId);

    List<PartyAddress> findByPartyId(Long partyId);

    PageResult<PartyAddress> search(PartyAddressSearchRequest request, Long partyId);
}
