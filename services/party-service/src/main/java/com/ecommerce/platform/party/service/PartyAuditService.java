package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.request.PartyAuditSearchRequest;
import com.ecommerce.platform.party.dto.response.PartyAuditResponse;

import java.util.List;

public interface PartyAuditService {

    void logEvent(Long partyId, String eventType, String eventName, String entityType,
                  String entityId, String actor, String source, Object oldData,
                  Object newData, List<String> changedFields);

    PageResult<PartyAuditResponse> searchAudit(PartyAuditSearchRequest request);
}
