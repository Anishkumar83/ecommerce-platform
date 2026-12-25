package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.dto.request.CreatePartyRelationRequest;
import com.ecommerce.platform.party.dto.response.PartyRelationResponse;
import com.ecommerce.platform.party.exception.InvalidRelationshipException;
import com.ecommerce.platform.party.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.party.repository.PartyRelationRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PartyRelationService Tests")
class PartyRelationServiceTest {

    @Mock
    private PartyRepository partyRepository;
    @Mock
    private PartyRoleRepository partyRoleRepository;
    @Mock
    private PartyRelationRepository partyRelationRepository;
    @Mock
    private PartyAuditService partyAuditService;

    private PartyRelationServiceImpl partyRelationService;

    @BeforeEach
    void setUp() {
        partyRelationService = new PartyRelationServiceImpl();
        partyRelationService.setPartyRepository(partyRepository);
        partyRelationService.setPartyRoleRepository(partyRoleRepository);
        partyRelationService.setPartyRelationRepository(partyRelationRepository);
        partyRelationService.setPartyAuditService(partyAuditService);
    }

    @Test
    @DisplayName("Should create valid role-aware relationship")
    void testCreateRelationSuccess() {
        Party fromParty = Party.builder().id(1L).referenceId("PTY001").displayName("Creator One").build();
        Party toParty = Party.builder().id(2L).referenceId("PTY002").displayName("Brand Two").build();

        when(partyRepository.findByReferenceId("PTY001")).thenReturn(Optional.of(fromParty));
        when(partyRepository.findByReferenceId("PTY002")).thenReturn(Optional.of(toParty));
        when(partyRoleRepository.hasActiveRole(1L, "CREATOR")).thenReturn(true);
        when(partyRoleRepository.hasActiveRole(2L, "SELLER")).thenReturn(true);
        when(partyRelationRepository.findActiveRelationship(1L, "CREATOR", 2L, "SELLER", "COLLABORATES_WITH"))
                .thenReturn(Optional.empty());

        PartyRelation mockSaved = PartyRelation.builder()
                .id(10L)
                .referenceId("PREL001")
                .fromPartyId(1L)
                .fromRoleCode("CREATOR")
                .toPartyId(2L)
                .toRoleCode("SELLER")
                .relationCode("COLLABORATES_WITH")
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .build();
        when(partyRelationRepository.save(any(PartyRelation.class))).thenReturn(mockSaved);

        CreatePartyRelationRequest request = CreatePartyRelationRequest.builder()
                .fromPartyReferenceId("PTY001")
                .fromRoleCode("CREATOR")
                .toPartyReferenceId("PTY002")
                .toRoleCode("SELLER")
                .relationCode("COLLABORATES_WITH")
                .build();

        PartyRelationResponse response = partyRelationService.createRelation(request);

        assertNotNull(response);
        assertEquals("COLLABORATES_WITH", response.getRelationCode());
        assertEquals("CREATOR", response.getFromRoleCode());
        assertEquals("SELLER", response.getToRoleCode());
        verify(partyRelationRepository, times(1)).save(any(PartyRelation.class));
    }

    @Test
    @DisplayName("Should reject relation if party does not possess designated role")
    void testCreateRelationMissingRoleThrowsException() {
        Party fromParty = Party.builder().id(1L).referenceId("PTY001").build();
        Party toParty = Party.builder().id(2L).referenceId("PTY002").build();

        when(partyRepository.findByReferenceId("PTY001")).thenReturn(Optional.of(fromParty));
        when(partyRepository.findByReferenceId("PTY002")).thenReturn(Optional.of(toParty));
        when(partyRoleRepository.hasActiveRole(1L, "CREATOR")).thenReturn(false);

        CreatePartyRelationRequest request = CreatePartyRelationRequest.builder()
                .fromPartyReferenceId("PTY001")
                .fromRoleCode("CREATOR")
                .toPartyReferenceId("PTY002")
                .toRoleCode("SELLER")
                .relationCode("COLLABORATES_WITH")
                .build();

        assertThrows(InvalidRelationshipException.class, () -> partyRelationService.createRelation(request));
    }

    @Test
    @DisplayName("Should reject self-relation in identical role")
    void testCreateSelfRelationThrowsException() {
        Party sameParty = Party.builder().id(1L).referenceId("PTY001").build();
        when(partyRepository.findByReferenceId("PTY001")).thenReturn(Optional.of(sameParty));

        CreatePartyRelationRequest request = CreatePartyRelationRequest.builder()
                .fromPartyReferenceId("PTY001")
                .fromRoleCode("CREATOR")
                .toPartyReferenceId("PTY001")
                .toRoleCode("CREATOR")
                .relationCode("COLLABORATES_WITH")
                .build();

        assertThrows(InvalidRelationshipException.class, () -> partyRelationService.createRelation(request));
    }
}
