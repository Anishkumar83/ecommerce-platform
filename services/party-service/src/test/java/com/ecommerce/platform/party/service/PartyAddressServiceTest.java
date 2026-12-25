package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyAddress;
import com.ecommerce.platform.party.dto.request.DeletePartyAddressRequest;
import com.ecommerce.platform.party.dto.request.SavePartyAddressRequest;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.repository.PartyAddressRepository;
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
class PartyAddressServiceTest {

    @Mock private PartyRepository partyRepository;
    @Mock private PartyAddressRepository partyAddressRepository;
    @Mock private PartyAuditService partyAuditService;
    private PartyAddressServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PartyAddressServiceImpl();
        service.setPartyRepository(partyRepository);
        service.setPartyAddressRepository(partyAddressRepository);
        service.setPartyAuditService(partyAuditService);
    }

    @Test
    void createsPrimaryAfterResettingPrevious() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(partyAddressRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        assertTrue(service.saveAddress(SavePartyAddressRequest.builder().partyReferenceId("PTY1").addressType("BUSINESS").addressLine1("1 Main").city("Pune").postalCode("411001").countryCode("IND").isPrimary(true).build()).getIsPrimary());
        verify(partyAddressRepository).resetPrimaryForType(1L, "BUSINESS");
        ArgumentCaptor<PartyAddress> saved = ArgumentCaptor.forClass(PartyAddress.class);
        verify(partyAddressRepository).save(saved.capture());
        assertEquals(1L, saved.getValue().getPartyId());
        assertNotNull(saved.getValue().getReferenceId());
    }

    @Test
    void conflictingUpdateIsNotReportedOrAuditedAsSuccess() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(partyAddressRepository.findByReferenceId("REF1")).thenReturn(Optional.of(PartyAddress.builder().id(5L).referenceId("REF1").partyId(1L).version(3L).build()));
        when(partyAddressRepository.update(any())).thenThrow(new OptimisticLockException("stale"));
        assertThrows(OptimisticLockException.class, () -> service.saveAddress(SavePartyAddressRequest.builder().partyReferenceId("PTY1").addressType("BUSINESS").addressLine1("1 Main").city("Pune").postalCode("411001").countryCode("IND").referenceId("REF1").build()));
        verifyNoInteractions(partyAuditService);
    }

    @Test
    void unknownPartyIsRejected() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.empty());
        assertThrows(PartyNotFoundException.class, () -> service.saveAddress(SavePartyAddressRequest.builder().partyReferenceId("PTY1").addressType("BUSINESS").addressLine1("1 Main").city("Pune").postalCode("411001").countryCode("IND").build()));
        verifyNoInteractions(partyAddressRepository);
    }

    @Test
    void deleteUsesLoadedVersion() throws Exception {
        when(partyAddressRepository.findByReferenceId("REF1")).thenReturn(Optional.of(PartyAddress.builder().id(5L).referenceId("REF1").partyId(1L).version(3L).build()));
        service.deleteAddress(new DeletePartyAddressRequest("REF1"));
        verify(partyAddressRepository).delete(5L, 3L);
    }

    @Test
    void listsMappedToPartyReference() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(partyAddressRepository.findByPartyId(1L)).thenReturn(List.of(PartyAddress.builder().id(5L).referenceId("REF1").partyId(1L).version(3L).build()));
        assertEquals("PTY1", service.getPartyAddresses("PTY1").get(0).getPartyReferenceId());
    }
}
