package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.PartyAudit;
import com.ecommerce.platform.party.dto.request.PartyAuditSearchRequest;
import com.ecommerce.platform.party.repository.PartyAuditRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PartyAuditServiceTest {

    @Mock private PartyAuditRepository partyAuditRepository;
    @Mock private PartyRepository partyRepository;
    private PartyAuditServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PartyAuditServiceImpl();
        service.setPartyAuditRepository(partyAuditRepository);
        service.setPartyRepository(partyRepository);
    }

    @Test
    void serializesPayloadAndAppliesDefaults() throws Exception {
        service.logEvent(1L, "E", "Event", "PARTY", "PTY1", null, null, null, List.of("x"), List.of("name"));
        ArgumentCaptor<PartyAudit> saved = ArgumentCaptor.forClass(PartyAudit.class);
        verify(partyAuditRepository).save(saved.capture());
        assertEquals("SYSTEM", saved.getValue().getActor());
        assertEquals("[\"name\"]", saved.getValue().getChangedFields());
    }

    @Test
    void entitiesWithTimestampsAreAudited() {
        PartyAudit entity = PartyAudit.builder().createdAt(java.time.Instant.EPOCH).build();
        service.logEvent(1L, "E", "Event", "PARTY", "PTY1", "a", "s", null, entity, null);
        ArgumentCaptor<PartyAudit> saved = ArgumentCaptor.forClass(PartyAudit.class);
        verify(partyAuditRepository).save(saved.capture());
        assertTrue(saved.getValue().getNewData().contains("1970-01-01T00:00:00Z"));
    }

    @Test
    void auditFailureNeverBreaksTheBusinessCall() throws Exception {
        when(partyAuditRepository.save(any())).thenThrow(new IllegalStateException("db down"));
        assertDoesNotThrow(() -> service.logEvent(1L, "E", "Event", "PARTY", "PTY1", "a", "s", null, null, null));
    }

    @Test
    void unknownPartySearchReturnsEmptyPage() throws Exception {
        when(partyRepository.findByReferenceId("NOPE")).thenReturn(Optional.empty());
        PageResult<?> page = service.searchAudit(PartyAuditSearchRequest.builder().partyReferenceId("NOPE").build());
        assertEquals(0L, page.getTotalElements());
        verifyNoInteractions(partyAuditRepository);
    }
}
