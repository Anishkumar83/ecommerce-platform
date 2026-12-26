package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.client.IdentityClient;
import com.ecommerce.platform.party.client.IdentityUserSummary;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyUser;
import com.ecommerce.platform.party.dto.request.AssociatePartyUserRequest;
import com.ecommerce.platform.party.dto.request.UnassociatePartyUserRequest;
import com.ecommerce.platform.party.exception.IdentityIntegrationException;
import com.ecommerce.platform.party.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyUserRepository;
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
class PartyUserServiceTest {

    @Mock private PartyRepository partyRepository;
    @Mock private PartyUserRepository partyUserRepository;
    @Mock private IdentityClient identityClient;
    @Mock private PartyAuditService partyAuditService;
    private PartyUserServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PartyUserServiceImpl();
        service.setPartyRepository(partyRepository);
        service.setPartyUserRepository(partyUserRepository);
        service.setIdentityClient(identityClient);
        service.setPartyAuditService(partyAuditService);
    }

    @Test
    void associatesByReferenceWithoutNumericId() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(identityClient.getUserByReferenceId("USR1")).thenReturn(Optional.of(IdentityUserSummary.builder().referenceId("USR1").username("ann").build()));
        when(partyUserRepository.findByPartyIdAndUserReferenceIdAndRelationCode(1L, "USR1", "OWNER")).thenReturn(Optional.empty());
        when(partyUserRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        service.associateUser(AssociatePartyUserRequest.builder().partyReferenceId("PTY1").userReferenceId("USR1").relationCode("OWNER").build());
        ArgumentCaptor<PartyUser> saved = ArgumentCaptor.forClass(PartyUser.class);
        verify(partyUserRepository).save(saved.capture());
        assertEquals("USR1", saved.getValue().getUserReferenceId());
        assertNull(saved.getValue().getUserId());
    }

    @Test
    void rejectsActiveDuplicateAndReactivatesInactive() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(identityClient.getUserByReferenceId("USR1")).thenReturn(Optional.of(IdentityUserSummary.builder().referenceId("USR1").username("ann").build()));
        when(partyUserRepository.findByPartyIdAndUserReferenceIdAndRelationCode(1L, "USR1", "OWNER")).thenReturn(Optional.of(PartyUser.builder().id(7L).partyId(1L).userReferenceId("USR1").relationCode("OWNER").activeCode("ACTV").version(2L).build()), Optional.of(PartyUser.builder().id(7L).partyId(1L).userReferenceId("USR1").relationCode("OWNER").activeCode("INACTV").version(2L).build()));
        assertThrows(ResourceAlreadyExistsException.class, () -> service.associateUser(AssociatePartyUserRequest.builder().partyReferenceId("PTY1").userReferenceId("USR1").relationCode("OWNER").build()));
        assertEquals("ACTV", service.associateUser(AssociatePartyUserRequest.builder().partyReferenceId("PTY1").userReferenceId("USR1").relationCode("OWNER").build()).getActiveCode());
        verify(partyUserRepository).updateStatus(7L, "ACTIVE", "ACTV", 2L);
    }

    @Test
    void unassociatesOnlyTheRequestedUser() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(identityClient.getUserByReferenceId("USR1")).thenReturn(Optional.of(IdentityUserSummary.builder().referenceId("USR1").username("ann").build()));
        when(partyUserRepository.findByPartyId(1L)).thenReturn(List.of(PartyUser.builder().id(6L).partyId(1L).userReferenceId("USR-OTHER").relationCode("OWNER").activeCode("ACTV").version(2L).build(), PartyUser.builder().id(7L).partyId(1L).userReferenceId("USR1").relationCode("OWNER").activeCode("ACTV").version(2L).build()));
        service.unassociateUser(UnassociatePartyUserRequest.builder().partyReferenceId("PTY1").userReferenceId("USR1").build());
        verify(partyUserRepository).updateStatus(7L, "INACTIVE", "INACTV", 2L);
    }

    @Test
    void identityOutageStopsAssociation() throws Exception {
        when(partyRepository.findByReferenceId("PTY1")).thenReturn(Optional.of(Party.builder().id(1L).referenceId("PTY1").build()));
        when(identityClient.getUserByReferenceId("USR1")).thenThrow(new IdentityIntegrationException("down", new RuntimeException()));
        assertThrows(IdentityIntegrationException.class, () -> service.associateUser(AssociatePartyUserRequest.builder().partyReferenceId("PTY1").userReferenceId("USR1").relationCode("OWNER").build()));
        verifyNoInteractions(partyUserRepository);
    }
}
