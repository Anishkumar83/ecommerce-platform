package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.dto.request.AssignPartyRoleRequest;
import com.ecommerce.platform.party.dto.request.RevokePartyRoleRequest;
import com.ecommerce.platform.party.dto.response.PartyRoleResponse;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PartyRoleService Tests")
class PartyRoleServiceTest {

    @Mock
    private PartyRepository partyRepository;
    @Mock
    private PartyRoleRepository partyRoleRepository;
    @Mock
    private PartyAuditService partyAuditService;

    private PartyRoleServiceImpl partyRoleService;

    @BeforeEach
    void setUp() {
        partyRoleService = new PartyRoleServiceImpl();
        partyRoleService.setPartyRepository(partyRepository);
        partyRoleService.setPartyRoleRepository(partyRoleRepository);
        partyRoleService.setPartyAuditService(partyAuditService);
    }

    @Test
    @DisplayName("Should assign new role successfully")
    void testAssignRoleSuccess() {
        Party party = Party.builder().id(1L).referenceId("PTY001").displayName("Test Corp").build();
        when(partyRepository.findByReferenceId("PTY001")).thenReturn(Optional.of(party));
        when(partyRoleRepository.findByPartyIdAndRoleCode(1L, "SELLER")).thenReturn(Optional.empty());

        PartyRole savedRole = PartyRole.builder()
                .id(100L)
                .referenceId("PROLE001")
                .partyId(1L)
                .roleCode("SELLER")
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .build();
        when(partyRoleRepository.save(any(PartyRole.class))).thenReturn(savedRole);

        AssignPartyRoleRequest request = AssignPartyRoleRequest.builder()
                .partyReferenceId("PTY001")
                .roleCode("SELLER")
                .build();

        PartyRoleResponse response = partyRoleService.assignRole(request);

        assertNotNull(response);
        assertEquals("SELLER", response.getRoleCode());
        assertEquals("ACTIVE", response.getStatusCode());
        verify(partyRoleRepository, times(1)).save(any(PartyRole.class));
    }

    @Test
    @DisplayName("Should reject assigning duplicate active role")
    void testAssignDuplicateRoleThrowsException() {
        Party party = Party.builder().id(1L).referenceId("PTY001").displayName("Test Corp").build();
        when(partyRepository.findByReferenceId("PTY001")).thenReturn(Optional.of(party));

        PartyRole existingRole = PartyRole.builder()
                .id(100L)
                .partyId(1L)
                .roleCode("SELLER")
                .activeCode("ACTV")
                .build();
        when(partyRoleRepository.findByPartyIdAndRoleCode(1L, "SELLER")).thenReturn(Optional.of(existingRole));

        AssignPartyRoleRequest request = AssignPartyRoleRequest.builder()
                .partyReferenceId("PTY001")
                .roleCode("SELLER")
                .build();

        assertThrows(ResourceAlreadyExistsException.class, () -> partyRoleService.assignRole(request));
    }

    @Test
    @DisplayName("Should revoke active role successfully")
    void testRevokeRoleSuccess() {
        Party party = Party.builder().id(1L).referenceId("PTY001").displayName("Test Corp").build();
        when(partyRepository.findByReferenceId("PTY001")).thenReturn(Optional.of(party));

        PartyRole existingRole = PartyRole.builder()
                .id(100L)
                .referenceId("PROLE001")
                .partyId(1L)
                .roleCode("CUSTOMER")
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .version(1L)
                .build();
        when(partyRoleRepository.findByPartyIdAndRoleCode(1L, "CUSTOMER")).thenReturn(Optional.of(existingRole));
        when(partyRoleRepository.updateStatus(100L, "INACTIVE", "INACTV", 1L)).thenReturn(1);

        RevokePartyRoleRequest request = RevokePartyRoleRequest.builder()
                .partyReferenceId("PTY001")
                .roleCode("CUSTOMER")
                .build();

        PartyRoleResponse response = partyRoleService.revokeRole(request);

        assertNotNull(response);
        assertEquals("INACTIVE", response.getStatusCode());
        assertEquals("INACTV", response.getActiveCode());
        verify(partyRoleRepository, times(1)).updateStatus(100L, "INACTIVE", "INACTV", 1L);
    }
}
