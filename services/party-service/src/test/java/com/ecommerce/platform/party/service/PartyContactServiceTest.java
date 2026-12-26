package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.dto.request.DeletePartyContactRequest;
import com.ecommerce.platform.party.dto.request.SavePartyContactRequest;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.repository.PartyContactRepository;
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
class PartyContactServiceTest {

    @Mock private PartyRepository partyRepository;
    @Mock private PartyContactRepository partyContactRepository;
    @Mock private PartyAuditService partyAuditService;
    private PartyContactServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PartyContactServiceImpl();
        service.setPartyRepository(partyRepository);
        service.setPartyContactRepository(partyContactRepository);
        service.setPartyAuditService(partyAuditService);
    }

    @Test
    void createsPrimaryAfterResettingPrevious() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(partyContactRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        assertTrue(service.saveContact(SavePartyContactRequest.builder().partyReferenceId("PTY1").contactType("EMAIL").contactValue("a@b.c").isPrimary(true).build()).getIsPrimary());
        verify(partyContactRepository).resetPrimaryForType(1L, "EMAIL");
        ArgumentCaptor<PartyContact> saved = ArgumentCaptor.forClass(PartyContact.class);
        verify(partyContactRepository).save(saved.capture());
        assertEquals(1L, saved.getValue().getPartyId());
        assertNotNull(saved.getValue().getReferenceId());
    }

    @Test
    void conflictingUpdateIsNotReportedOrAuditedAsSuccess() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(partyContactRepository.findByReferenceId("REF1")).thenReturn(Optional.of(PartyContact.builder().id(5L).referenceId("REF1").partyId(1L).version(3L).build()));
        when(partyContactRepository.update(any())).thenThrow(new OptimisticLockException("stale"));
        assertThrows(OptimisticLockException.class, () -> service.saveContact(SavePartyContactRequest.builder().partyReferenceId("PTY1").contactType("EMAIL").contactValue("a@b.c").referenceId("REF1").build()));
        verifyNoInteractions(partyAuditService);
    }

    @Test
    void unknownPartyIsRejected() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.empty());
        assertThrows(PartyNotFoundException.class, () -> service.saveContact(SavePartyContactRequest.builder().partyReferenceId("PTY1").contactType("EMAIL").contactValue("a@b.c").build()));
        verifyNoInteractions(partyContactRepository);
    }

    @Test
    void deleteUsesLoadedVersion() throws Exception {
        when(partyContactRepository.findByReferenceId("REF1")).thenReturn(Optional.of(PartyContact.builder().id(5L).referenceId("REF1").partyId(1L).version(3L).build()));
        service.deleteContact(new DeletePartyContactRequest("REF1"));
        verify(partyContactRepository).delete(5L, 3L);
    }

    @Test
    void listsMappedToPartyReference() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(partyContactRepository.findByPartyId(1L)).thenReturn(List.of(PartyContact.builder().id(5L).referenceId("REF1").partyId(1L).version(3L).build()));
        assertEquals("PTY1", service.getPartyContacts("PTY1").get(0).getPartyReferenceId());
    }
}
