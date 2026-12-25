package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.party.domain.PartyRole;

import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface PartyRoleRepository {

    PartyRole save(PartyRole partyRole);

    int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion);

    Optional<PartyRole> findById(Long id);

    Optional<PartyRole> findByReferenceId(String referenceId);

    Optional<PartyRole> findByPartyIdAndRoleCode(Long partyId, String roleCode);

    List<PartyRole> findByPartyId(Long partyId);

    List<PartyRole> findActiveByPartyId(Long partyId);

    boolean hasActiveRole(Long partyId, String roleCode);

    Map<String, Long> getRoleDistribution();
}
