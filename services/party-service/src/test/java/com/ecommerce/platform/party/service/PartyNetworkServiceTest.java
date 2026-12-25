package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.dto.network.OnboardPartyRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailResponse;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchResponse;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationRequest;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationResponse;
import com.ecommerce.platform.party.dto.request.PartyDetailRequest;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.repository.PartyContactRepository;
import com.ecommerce.platform.party.repository.PartyRelationRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import com.ecommerce.platform.party.repository.PartyUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PartyNetworkService Tests")
class PartyNetworkServiceTest {

    @Mock
    private PartyRepository partyRepository;
    @Mock
    private PartyRoleRepository partyRoleRepository;
    @Mock
    private PartyUserRepository partyUserRepository;
    @Mock
    private PartyRelationRepository partyRelationRepository;
    @Mock
    private PartyContactRepository partyContactRepository;
    @Mock
    private PartyAuditService partyAuditService;
    @Mock
    private PartyService partyService;

    private PartyNetworkServiceImpl partyNetworkService;

    @BeforeEach
    void setUp() {
        partyNetworkService = new PartyNetworkServiceImpl();
        partyNetworkService.setPartyRepository(partyRepository);
        partyNetworkService.setPartyRoleRepository(partyRoleRepository);
        partyNetworkService.setPartyUserRepository(partyUserRepository);
        partyNetworkService.setPartyRelationRepository(partyRelationRepository);
        partyNetworkService.setPartyContactRepository(partyContactRepository);
        partyNetworkService.setPartyAuditService(partyAuditService);
        partyNetworkService.setPartyService(partyService);
    }

    @Test
    @DisplayName("Should traverse network with depth control and cycle protection")
    void testSearchNetworkWithDepthAndCycleProtection() {
        Party p1 = Party.builder().id(1L).referenceId("PTY-ROOT").displayName("Root Party").typeCode("ENTITY").statusCode("ACTIVE").build();
        Party p2 = Party.builder().id(2L).referenceId("PTY-NODE2").displayName("Node 2").typeCode("ENTITY").statusCode("ACTIVE").build();

        when(partyRepository.findByReferenceId("PTY-ROOT")).thenReturn(Optional.of(p1));
        when(partyRepository.findById(1L)).thenReturn(Optional.of(p1));
        when(partyRepository.findById(2L)).thenReturn(Optional.of(p2));

        // Create a cycle: 1 -> 2 and 2 -> 1
        PartyRelation rel1 = PartyRelation.builder()
                .id(101L).referenceId("REL-001")
                .fromPartyId(1L).fromRoleCode("PLATFORM")
                .toPartyId(2L).toRoleCode("PARTNER")
                .relationCode("MANAGES").statusCode("ACTIVE").build();

        PartyRelation rel2 = PartyRelation.builder()
                .id(102L).referenceId("REL-002")
                .fromPartyId(2L).fromRoleCode("PARTNER")
                .toPartyId(1L).toRoleCode("PLATFORM")
                .relationCode("REPRESENTS").statusCode("ACTIVE").build();

        when(partyRelationRepository.findByFromPartyId(1L)).thenReturn(List.of(rel1));
        when(partyRelationRepository.findByFromPartyId(2L)).thenReturn(List.of(rel2));
        when(partyRelationRepository.findByToPartyId(anyLong())).thenReturn(Collections.emptyList());

        when(partyRoleRepository.findByPartyId(anyLong())).thenReturn(List.of(PartyRole.builder().roleCode("PARTNER").build()));
        when(partyUserRepository.findByPartyId(anyLong())).thenReturn(Collections.emptyList());

        PartyNetworkSearchRequest req = PartyNetworkSearchRequest.builder()
                .partyReferenceId("PTY-ROOT")
                .depth(3)
                .direction("OUTGOING")
                .build();

        PartyNetworkSearchResponse response = partyNetworkService.searchNetwork(req);

        assertNotNull(response);
        // Traversal terminated cleanly without infinite loop!
        assertEquals(2, response.getTotalNodes());
        assertEquals(2, response.getTotalEdges());
    }

    @Test
    @DisplayName("Should validate valid semantic relationship: PLATFORM MANAGES PARTNER")
    void testValidateRelationSemanticSuccess() {
        Party platform = Party.builder().id(1L).referenceId("PTY-PLATFORM-001").typeCode("ENTITY").build();
        Party partner = Party.builder().id(2L).referenceId("PTY-PARTNER-001").typeCode("ENTITY").build();

        when(partyRepository.findByReferenceId("PTY-PLATFORM-001")).thenReturn(Optional.of(platform));
        when(partyRepository.findByReferenceId("PTY-PARTNER-001")).thenReturn(Optional.of(partner));
        when(partyRoleRepository.hasActiveRole(1L, "PLATFORM")).thenReturn(true);
        when(partyRoleRepository.hasActiveRole(2L, "PARTNER")).thenReturn(true);
        when(partyRelationRepository.findActiveRelationship(1L, "PLATFORM", 2L, "PARTNER", "MANAGES"))
                .thenReturn(Optional.empty());

        ValidateNetworkRelationRequest req = ValidateNetworkRelationRequest.builder()
                .fromPartyReferenceId("PTY-PLATFORM-001")
                .fromRoleCode("PLATFORM")
                .toPartyReferenceId("PTY-PARTNER-001")
                .toRoleCode("PARTNER")
                .relationCode("MANAGES")
                .build();

        ValidateNetworkRelationResponse resp = partyNetworkService.validateRelation(req);

        assertTrue(resp.isValid());
        assertNull(resp.getIssues());
    }

    @Test
    @DisplayName("Should fail validation on invalid semantic relationship: CUSTOMER MANAGES PLATFORM")
    void testValidateRelationSemanticFailure() {
        Party cust = Party.builder().id(10L).referenceId("PTY-CUST-001").typeCode("PERSON").build();
        Party plat = Party.builder().id(1L).referenceId("PTY-PLATFORM-001").typeCode("ENTITY").build();

        when(partyRepository.findByReferenceId("PTY-CUST-001")).thenReturn(Optional.of(cust));
        when(partyRepository.findByReferenceId("PTY-PLATFORM-001")).thenReturn(Optional.of(plat));
        when(partyRoleRepository.hasActiveRole(10L, "CUSTOMER")).thenReturn(true);
        when(partyRoleRepository.hasActiveRole(1L, "PLATFORM")).thenReturn(true);

        ValidateNetworkRelationRequest req = ValidateNetworkRelationRequest.builder()
                .fromPartyReferenceId("PTY-CUST-001")
                .fromRoleCode("CUSTOMER")
                .toPartyReferenceId("PTY-PLATFORM-001")
                .toRoleCode("PLATFORM")
                .relationCode("MANAGES")
                .build();

        ValidateNetworkRelationResponse resp = partyNetworkService.validateRelation(req);

        assertFalse(resp.isValid());
        assertNotNull(resp.getIssues());
        assertTrue(resp.getIssues().contains("cannot create 'MANAGES' linkage"));
    }

    @Test
    @DisplayName("Should reject self-relationships")
    void testValidateRelationSelfRelationProhibited() {
        ValidateNetworkRelationRequest req = ValidateNetworkRelationRequest.builder()
                .fromPartyReferenceId("PTY-SELLER-001")
                .fromRoleCode("SELLER")
                .toPartyReferenceId("PTY-SELLER-001")
                .toRoleCode("SELLER")
                .relationCode("PARTNERS_WITH")
                .build();

        ValidateNetworkRelationResponse resp = partyNetworkService.validateRelation(req);

        assertFalse(resp.isValid());
        assertTrue(resp.getIssues().contains("Self-relationships are prohibited"));
    }

    @Test
    @DisplayName("Should onboard party and connect to platform")
    void testOnboardPartySuccess() {
        Party rootPlatform = Party.builder().id(1L).referenceId("PTY-PLATFORM-001").build();
        when(partyRepository.findByReferenceId("PTY-PLATFORM-001")).thenReturn(Optional.of(rootPlatform));

        when(partyRepository.save(any(Party.class))).thenAnswer(invocation -> {
            Party p = invocation.getArgument(0);
            p.setId(99L);
            return p;
        });

        PartyResponse mockPartyResponse = PartyResponse.builder()
                .referenceId("PTY-NEW-01")
                .displayName("New Brand Partner")
                .typeCode("ENTITY")
                .build();
        when(partyService.getPartyDetail(any(PartyDetailRequest.class))).thenReturn(mockPartyResponse);

        OnboardPartyRequest req = OnboardPartyRequest.builder()
                .partyName("New Brand Partner")
                .partyType("ENTITY")
                .roleCode("PARTNER")
                .adminUserReferenceId("USR-ADMIN-1")
                .email("partner@newbrand.com")
                .relationWithPlatform("MANAGES")
                .build();

        PartyResponse response = partyNetworkService.onboardParty(req);

        assertNotNull(response);
        assertEquals("New Brand Partner", response.getDisplayName());
        verify(partyRoleRepository, times(1)).save(any());
        verify(partyRelationRepository, times(1)).save(any());
        verify(partyAuditService, times(1)).logEvent(any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    @DisplayName("Should retrieve detailed network information for a party")
    void testGetNetworkDetail() {
        Party party = Party.builder().id(5L).referenceId("PTY-SELLER-001").displayName("Seller Alpha").build();
        when(partyRepository.findByReferenceId("PTY-SELLER-001")).thenReturn(Optional.of(party));

        PartyResponse detail = PartyResponse.builder()
                .referenceId("PTY-SELLER-001")
                .displayName("Seller Alpha")
                .roles(Collections.emptyList())
                .users(Collections.emptyList())
                .build();
        when(partyService.getPartyDetail(any())).thenReturn(detail);

        PartyRelation outRel = PartyRelation.builder().id(1L).fromPartyId(5L).toPartyId(6L).relationCode("PARTNERS_WITH").build();
        PartyRelation inRel = PartyRelation.builder().id(2L).fromPartyId(1L).toPartyId(5L).relationCode("ONBOARDS").build();

        when(partyRelationRepository.findByFromPartyId(5L)).thenReturn(List.of(outRel));
        when(partyRelationRepository.findByToPartyId(5L)).thenReturn(List.of(inRel));

        PartyNetworkDetailRequest req = PartyNetworkDetailRequest.builder()
                .partyReferenceId("PTY-SELLER-001")
                .build();

        PartyNetworkDetailResponse resp = partyNetworkService.getNetworkDetail(req);

        assertNotNull(resp);
        assertEquals(1, resp.getOutgoingRelations().size());
        assertEquals(1, resp.getIncomingRelations().size());
        assertEquals(2, resp.getTotalRelationsCount());
    }
}
