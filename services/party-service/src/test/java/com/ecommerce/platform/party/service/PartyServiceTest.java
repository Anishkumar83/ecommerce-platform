package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.dto.request.CreatePartyRequest;
import com.ecommerce.platform.party.dto.request.PartyDetailRequest;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
import com.ecommerce.platform.party.dto.request.PartyStatusRequest;
import com.ecommerce.platform.party.dto.request.UpdatePartyRequest;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.dto.response.PartyStatsResponse;
import com.ecommerce.platform.party.dto.response.PartySummaryResponse;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PartyService Tests")
class PartyServiceTest {

    @Mock
    private PartyRepository partyRepository;
    @Mock
    private PartyRoleRepository partyRoleRepository;
    @Mock
    private PartyRoleService partyRoleService;
    @Mock
    private PartyUserService partyUserService;
    @Mock
    private PartyAddressService partyAddressService;
    @Mock
    private PartyContactService partyContactService;
    @Mock
    private PartyAuditService partyAuditService;

    private PartyServiceImpl partyService;

    @BeforeEach
    void setUp() {
        partyService = new PartyServiceImpl();
        partyService.setPartyRepository(partyRepository);
        partyService.setPartyRoleRepository(partyRoleRepository);
        partyService.setPartyRoleService(partyRoleService);
        partyService.setPartyUserService(partyUserService);
        partyService.setPartyAddressService(partyAddressService);
        partyService.setPartyContactService(partyContactService);
        partyService.setPartyAuditService(partyAuditService);
    }

    @Test
    @DisplayName("Should create party successfully with basic details")
    void testCreatePartySuccess() {
        CreatePartyRequest request = CreatePartyRequest.builder()
                .typeCode("PERSON")
                .displayName("Alice Morgan")
                .legalName("Alice Morgan")
                .initialRoles(List.of("CREATOR", "CUSTOMER"))
                .primaryEmail("alice@morgan.io")
                .build();

        Party mockSaved = Party.builder()
                .id(10L)
                .referenceId("PTY2026092612345600000001")
                .typeCode("PERSON")
                .displayName("Alice Morgan")
                .legalName("Alice Morgan")
                .statusCode("DRAFT")
                .activeCode("ACTV")
                .kycStatus("PENDING")
                .workflowStep("BASIC_INFO")
                .version(0L)
                .build();

        when(partyRepository.save(any(Party.class))).thenReturn(mockSaved);
        when(partyRepository.findByReferenceId("PTY2026092612345600000001")).thenReturn(Optional.of(mockSaved));
        when(partyRoleService.getPartyRoles(anyString())).thenReturn(List.of());
        when(partyUserService.getPartyUsers(anyString())).thenReturn(List.of());
        when(partyAddressService.getPartyAddresses(anyString())).thenReturn(List.of());
        when(partyContactService.getPartyContacts(anyString())).thenReturn(List.of());

        PartyResponse response = partyService.createParty(request);

        assertNotNull(response);
        assertEquals("Alice Morgan", response.getDisplayName());
        assertEquals("PERSON", response.getTypeCode());
        assertEquals("DRAFT", response.getStatusCode());
        verify(partyRepository, times(1)).save(any(Party.class));
        verify(partyRoleService, times(2)).assignRole(any());
        verify(partyContactService, times(1)).saveContact(any());
    }

    @Test
    @DisplayName("Should update party display and legal name")
    void testUpdatePartySuccess() {
        Party existing = Party.builder()
                .id(1L)
                .referenceId("PTY001")
                .displayName("Old Name")
                .legalName("Old Legal")
                .version(0L)
                .build();

        when(partyRepository.findByReferenceId("PTY001")).thenReturn(Optional.of(existing));
        when(partyRepository.update(any(Party.class))).thenReturn(1);

        UpdatePartyRequest request = UpdatePartyRequest.builder()
                .referenceId("PTY001")
                .displayName("New Name")
                .legalName("New Legal")
                .version(0L)
                .build();

        PartyResponse response = partyService.updateParty(request);

        assertNotNull(response);
        assertEquals("New Name", response.getDisplayName());
        assertEquals("New Legal", response.getLegalName());
        verify(partyRepository, times(1)).update(any(Party.class));
    }

    @Test
    @DisplayName("Should throw PartyNotFoundException when party does not exist")
    void testPartyNotFound() {
        when(partyRepository.findByReferenceId("NON_EXISTENT")).thenReturn(Optional.empty());

        PartyDetailRequest request = PartyDetailRequest.builder().referenceId("NON_EXISTENT").build();

        assertThrows(PartyNotFoundException.class, () -> partyService.getPartyDetail(request));
    }

    @Test
    @DisplayName("Should aggregate party stats accurately")
    void testGetPartyStats() {
        when(partyRepository.countTotalParties()).thenReturn(25L);
        when(partyRepository.countByTypeCode("PERSON")).thenReturn(15L);
        when(partyRepository.countByTypeCode("ENTITY")).thenReturn(10L);
        when(partyRepository.countByActiveCode("ACTV")).thenReturn(22L);
        when(partyRepository.countByStatusCode("KYC_PENDING")).thenReturn(4L);
        when(partyRepository.countByStatusCode("DRAFT")).thenReturn(2L);
        when(partyRepository.countByStatusCode("ACTIVE")).thenReturn(18L);
        when(partyRepository.countByStatusCode("VERIFIED")).thenReturn(1L);
        when(partyRepository.countByStatusCode("SUSPENDED")).thenReturn(0L);
        when(partyRepository.countByStatusCode("TERMINATED")).thenReturn(0L);
        when(partyRoleRepository.getRoleDistribution()).thenReturn(Map.of("CREATOR", 8L, "SELLER", 5L));

        PartyStatsResponse stats = partyService.getPartyStats();

        assertNotNull(stats);
        assertEquals(25L, stats.getTotalParties());
        assertEquals(15L, stats.getTotalPersons());
        assertEquals(10L, stats.getTotalEntities());
        assertEquals(22L, stats.getTotalActive());
        assertEquals(4L, stats.getPendingKyc());
        assertEquals(8L, stats.getRoleDistribution().get("CREATOR"));
    }
}
