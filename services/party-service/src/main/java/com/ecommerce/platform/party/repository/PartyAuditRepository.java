package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.PartyAudit;
import com.ecommerce.platform.party.dto.request.PartyAuditSearchRequest;

import java.util.Optional;

public interface PartyAuditRepository {

    PartyAudit save(PartyAudit audit);

    Optional<PartyAudit> findById(Long id);

    Optional<PartyAudit> findByReferenceId(String referenceId);

    PageResult<PartyAudit> search(PartyAuditSearchRequest request, Long partyId);
}
