package com.ecommerce.platform.party.service;

import com.ecommerce.platform.web.security.Caller;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyAudit;
import com.ecommerce.platform.party.dto.request.PartyAuditSearchRequest;
import com.ecommerce.platform.party.dto.response.PartyAuditResponse;
import com.ecommerce.platform.web.filter.CorrelationIdFilter;
import com.ecommerce.platform.party.repository.PartyAuditRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.util.ReferenceIdGenerator;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;

import java.util.List;
import java.util.Optional;

@Slf4j
@Setter
@NoArgsConstructor
public class PartyAuditServiceImpl implements PartyAuditService {

    private PartyAuditRepository partyAuditRepository;
    private PartyRepository partyRepository;
    private ObjectMapper objectMapper = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

    @Override
    public void logEvent(Long partyId, String eventType, String eventName, String entityType,
                         String entityId, String actor, String source, Object oldData,
                         Object newData, List<String> changedFields) {
        try {
            String oldJson = oldData != null ? objectMapper.writeValueAsString(oldData) : null;
            String newJson = newData != null ? objectMapper.writeValueAsString(newData) : null;
            String fieldsJson = changedFields != null ? objectMapper.writeValueAsString(changedFields) : null;

            String correlationId = MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID);
            String executionId = MDC.get(CorrelationIdFilter.MDC_EXECUTION_ID);

            PartyAudit audit = PartyAudit.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_AUDIT))
                    .partyId(partyId)
                    .eventType(eventType)
                    .eventName(eventName)
                    .entityType(entityType)
                    .entityId(entityId)
                    .actor(Caller.subjectOr(actor != null ? actor : "SYSTEM"))
                    .source(source != null ? source : "REST_API")
                    .correlationId(correlationId)
                    .executionId(executionId)
                    .oldData(oldJson)
                    .newData(newJson)
                    .changedFields(fieldsJson)
                    .build();

            partyAuditRepository.save(audit);
            log.info("Audit logged: event={}, entityType={}, entityId={}", eventType, entityType, entityId);
        } catch (Exception ex) {
            log.error("Failed to write audit log: event={}", eventType, ex);
        }
    }

    @Override
    public PageResult<PartyAuditResponse> searchAudit(PartyAuditSearchRequest request) {
        Long partyId = null;
        if (request.getPartyReferenceId() != null && !request.getPartyReferenceId().isBlank()) {
            Optional<Party> p = partyRepository.findByReferenceId(request.getPartyReferenceId());
            if (p.isPresent()) {
                partyId = p.get().getId();
            } else {
                return new PageResult<>(List.of(), request.getPage(), request.getSize(), 0L);
            }
        }

        PageResult<PartyAudit> result = partyAuditRepository.search(request, partyId);
        List<PartyAuditResponse> dtos = result.getContent().stream()
                .map(this::mapToResponse)
                .toList();

        return new PageResult<>(dtos, result.getPage(), result.getSize(), result.getTotalElements());
    }

    private PartyAuditResponse mapToResponse(PartyAudit a) {
        String partyRef = null;
        if (a.getPartyId() != null) {
            partyRef = partyRepository.findById(a.getPartyId())
                    .map(Party::getReferenceId)
                    .orElse(null);
        }

        return PartyAuditResponse.builder()
                .referenceId(a.getReferenceId())
                .partyReferenceId(partyRef)
                .eventType(a.getEventType())
                .eventName(a.getEventName())
                .entityType(a.getEntityType())
                .entityId(a.getEntityId())
                .actor(a.getActor())
                .source(a.getSource())
                .correlationId(a.getCorrelationId())
                .executionId(a.getExecutionId())
                .oldData(a.getOldData())
                .newData(a.getNewData())
                .changedFields(a.getChangedFields())
                .createdAt(a.getCreatedAt())
                .build();
    }
}
