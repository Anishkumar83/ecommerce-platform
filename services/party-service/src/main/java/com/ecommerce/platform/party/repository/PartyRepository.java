package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.party.dto.response.DailyPartyCount;
import java.util.List;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;

import java.util.Optional;

public interface PartyRepository {

    Party save(Party party);

    int update(Party party);

    int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion);

    int updateWorkflowStep(Long id, String workflowStep, String kycStatus, Long expectedVersion);

    Optional<Party> findById(Long id);

    Optional<Party> findByReferenceId(String referenceId);

    boolean existsByReferenceId(String referenceId);

    PageResult<Party> search(PartySearchRequest searchRequest);

    long countTotalParties();

    /** One entry per day for the last 30 days, oldest first. */
    List<DailyPartyCount> getDailyGrowth();

    long countByTypeCode(String typeCode);

    long countByStatusCode(String statusCode);

    long countByActiveCode(String activeCode);
}
