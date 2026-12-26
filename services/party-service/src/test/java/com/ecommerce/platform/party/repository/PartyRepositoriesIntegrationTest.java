package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.party.AbstractIntegrationTest;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyAddress;
import com.ecommerce.platform.party.domain.PartyAudit;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.domain.PartyUser;
import com.ecommerce.platform.party.dto.request.CreatePartyRequest;
import com.ecommerce.platform.party.dto.request.PartyAddressSearchRequest;
import com.ecommerce.platform.party.dto.request.PartyAuditSearchRequest;
import com.ecommerce.platform.party.dto.request.PartyContactSearchRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationSearchRequest;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
import com.ecommerce.platform.party.dto.request.PartyUserSearchRequest;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import com.ecommerce.platform.party.service.PartyService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/** Exercises every party repository's real SQL against PostgreSQL; each test rolls back. */
@SpringBootTest
@Transactional
class PartyRepositoriesIntegrationTest extends AbstractIntegrationTest {

    @Autowired private PartyRepository parties;
    @Autowired private PartyRoleRepository roles;
    @Autowired private PartyUserRepository partyUsers;
    @Autowired private PartyRelationRepository relations;
    @Autowired private PartyAddressRepository addresses;
    @Autowired private PartyContactRepository contacts;
    @Autowired private PartyAuditRepository audits;
    @Autowired private PartyService partyService;

    private static String unique(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    private Party newParty() {
        return parties.save(Party.builder().referenceId(unique("PTY")).typeCode("ENTITY")
                .displayName(unique("ItCorp")).legalName("It Corp Ltd").build());
    }

    @Test
    void dailyGrowthCountsTodayAndEndsAtTheTotal() {
        long addedBefore = parties.getDailyGrowth().getLast().added();
        newParty();
        var days = parties.getDailyGrowth();
        assertEquals(30, days.size());
        assertEquals(addedBefore + 1, days.getLast().added());
        assertEquals(parties.countTotalParties(), days.getLast().total());
    }

    @Test
    void partyRoundTripAndVersionConflict() {
        Party party = newParty();
        Party stale = parties.findById(party.getId()).orElseThrow();
        assertEquals("DRAFT", stale.getStatusCode());

        party.setDisplayName("Renamed");
        party.setStatusCode("TERMINATED"); // not an update() column: status has its own versioned method
        parties.update(party);
        Party reloaded = parties.findByReferenceId(party.getReferenceId()).orElseThrow();
        assertEquals("Renamed", reloaded.getDisplayName());
        assertEquals("DRAFT", reloaded.getStatusCode());
        assertEquals(1L, reloaded.getVersion());

        assertThrows(OptimisticLockException.class, () -> parties.update(stale));
        assertThrows(OptimisticLockException.class, () -> parties.updateStatus(party.getId(), "ACTIVE", "ACTV", 0L));
    }

    @Test
    void partySearchCombinesTextColumnRoleAndLinkFilters() {
        Party seller = newParty();
        Party partner = newParty();
        roles.save(PartyRole.builder().referenceId(unique("PROLE")).partyId(seller.getId()).roleCode("SELLER").build());
        relations.save(PartyRelation.builder().referenceId(unique("PREL")).fromPartyId(partner.getId()).fromRoleCode("PARTNER")
                .toPartyId(seller.getId()).toRoleCode("SELLER").relationCode("MANAGES").metadata("{\"tier\":\"gold\"}").build());

        PartySearchRequest request = PartySearchRequest.builder().query(seller.getDisplayName().toLowerCase())
                .typeCode("ENTITY").roleCode("SELLER").linkedPartyReferenceId(partner.getReferenceId()).build();
        assertEquals(1, parties.search(request).getTotalElements());
        request.setRoleCode("CREATOR");
        assertEquals(0, parties.search(request).getTotalElements());
        assertTrue(parties.search(new PartySearchRequest()).getTotalElements() >= 2);
        assertEquals(1, relations.search(PartyRelationSearchRequest.builder().relationCode("MANAGES").build(), seller.getId()).getTotalElements());
    }

    @Test
    void rolesAndRelationsRejectStaleStatusChanges() {
        Party party = newParty();
        PartyRole role = roles.save(PartyRole.builder().referenceId(unique("PROLE")).partyId(party.getId()).roleCode("PLATFORM").build());
        assertTrue(roles.hasActiveRole(party.getId(), "PLATFORM"));
        roles.updateStatus(role.getId(), "INACTIVE", "INACTV", 0L);
        assertEquals("INACTV", roles.findById(role.getId()).orElseThrow().getActiveCode());
        assertThrows(OptimisticLockException.class, () -> roles.updateStatus(role.getId(), "ACTIVE", "ACTV", 0L));

        PartyRelation relation = relations.save(PartyRelation.builder().referenceId(unique("PREL")).fromPartyId(party.getId())
                .fromRoleCode("PARTNER").toPartyId(newParty().getId()).toRoleCode("SELLER").relationCode("MANAGES").build());
        relations.deactivate(relation.getId(), 0L);
        assertNotNull(relations.findById(relation.getId()).orElseThrow().getEffectiveTo());
        assertThrows(OptimisticLockException.class, () -> relations.deactivate(relation.getId(), 0L));
    }

    @Test
    void addressesAndContactsUpdateDeleteAndConflict() {
        Party party = newParty();
        PartyAddress address = addresses.save(PartyAddress.builder().referenceId(unique("PADDR")).partyId(party.getId()).addressType("BUSINESS")
                .addressLine1("1 Main St").city("Pune").postalCode("411001").countryCode("IND").isPrimary(true).build());
        PartyAddress staleAddress = addresses.findById(address.getId()).orElseThrow();
        address.setCity("Mumbai");
        addresses.update(address);
        assertEquals("Mumbai", addresses.findByReferenceId(address.getReferenceId()).orElseThrow().getCity());
        assertThrows(OptimisticLockException.class, () -> addresses.update(staleAddress));
        assertThrows(OptimisticLockException.class, () -> addresses.delete(address.getId(), 0L));
        addresses.delete(address.getId(), address.getVersion());
        assertTrue(addresses.findByPartyId(party.getId()).isEmpty());
        assertEquals(1, addresses.search(PartyAddressSearchRequest.builder().activeCode("INACTV").build(), party.getId()).getTotalElements());

        PartyContact contact = contacts.save(PartyContact.builder().referenceId(unique("PCONT")).partyId(party.getId())
                .contactType("EMAIL").contactValue("it@example.com").build());
        PartyContact staleContact = contacts.findById(contact.getId()).orElseThrow();
        contact.setIsVerified(true);
        contacts.update(contact);
        assertTrue(contacts.findById(contact.getId()).orElseThrow().getIsVerified());
        assertThrows(OptimisticLockException.class, () -> contacts.update(staleContact));
        assertEquals(1, contacts.search(PartyContactSearchRequest.builder().contactType("EMAIL").build(), party.getId()).getTotalElements());
    }

    @Test
    void differentUsersWithoutNumericIdsCanShareARelation() {
        Party party = newParty();
        for (String ref : new String[]{"USR-IT-A", "USR-IT-B"}) {
            partyUsers.save(PartyUser.builder().referenceId(unique("PUSER")).partyId(party.getId())
                    .userReferenceId(ref).relationCode("MEMBER").build());
        }
        assertEquals(2, partyUsers.findActiveByPartyId(party.getId()).size());
        PartyUser found = partyUsers.findByPartyIdAndUserReferenceIdAndRelationCode(party.getId(), "USR-IT-B", "MEMBER").orElseThrow();
        assertEquals("USR-IT-B", found.getUserReferenceId());
        assertNull(found.getUserId());
        assertEquals(1, partyUsers.search(PartyUserSearchRequest.builder().userReferenceId("USR-IT-A").build(), party.getId()).getTotalElements());
    }

    @Test
    void auditPersistsJson() {
        Party party = newParty();
        PartyAudit audit = audits.save(PartyAudit.builder().referenceId(unique("PAUD")).partyId(party.getId()).eventType("IT_EVENT")
                .eventName("It").entityType("PARTY").entityId(party.getReferenceId()).actor("It-Actor").source("TEST")
                .newData("{\"a\":1}").changedFields("[\"a\"]").build());
        assertTrue(audits.findById(audit.getId()).orElseThrow().getNewData().contains("\"a\""));
        assertEquals(1, audits.search(PartyAuditSearchRequest.builder().actor("it-actor").build(), party.getId()).getTotalElements());
    }

    @Test
    void autoActivatePersistsStatusAndWorkflowStep() {
        PartyResponse created = partyService.createParty(CreatePartyRequest.builder()
                .typeCode("PERSON").displayName(unique("Auto")).autoActivate(true).build());
        assertEquals("ACTIVE", created.getStatusCode());
        assertEquals("COMPLETED", created.getWorkflowStep());
        assertEquals("SKIPPED", created.getKycStatus());
    }
}
