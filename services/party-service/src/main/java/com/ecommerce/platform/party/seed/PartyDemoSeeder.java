package com.ecommerce.platform.party.seed;

import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.domain.PartyUser;
import com.ecommerce.platform.party.repository.PartyRelationRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import com.ecommerce.platform.party.repository.PartyUserRepository;
import com.ecommerce.platform.party.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Development & Demo seed runner for the Party Network:
 * - 23 Demo Parties (Root Platform, Partners, Sellers, Creators, Influencers, Customers)
 * - Assigned Party Business Roles in party_mgmt.party_role
 * - IAM User Associations in party_mgmt.party_user
 * - Realistic inter-party commercial relationship graph in party_mgmt.party_relation
 * Completely idempotent and dev-profile gated.
 */
@Slf4j
@Component
@Profile({"dev", "local", "default"})
@ConditionalOnProperty(name = "demo.seed.enabled", havingValue = "true", matchIfMissing = true)
@Setter
@NoArgsConstructor
public class PartyDemoSeeder implements CommandLineRunner {

    private PartyRepository partyRepository;
    private PartyRoleRepository partyRoleRepository;
    private PartyUserRepository partyUserRepository;
    private PartyRelationRepository partyRelationRepository;

    @Override
    public void run(String... args) {
        log.info("Checking and seeding Party Ecosystem demo data and network topology...");

        seedPartiesAndRoles();
        seedPartyUsers();
        seedPartyRelationships();

        log.info("Party Ecosystem demo data & network graph seeded successfully.");
    }

    private void seedPartiesAndRoles() {
        List<PartySeedDef> parties = List.of(
                // 1. Root Platform Entity
                new PartySeedDef("PTY-PLATFORM-001", "ENTITY", "Zha E-Commerce Platform HQ", "Zha Global Technologies Inc.", "PLATFORM"),

                // 2-4. Partner ENTITY
                new PartySeedDef("PTY-PARTNER-001", "ENTITY", "Global Retail Alliance Ltd", "Global Retail Alliance Ltd", "PARTNER"),
                new PartySeedDef("PTY-PARTNER-002", "ENTITY", "Nexus Commerce Group", "Nexus Commerce Group LLC", "PARTNER"),
                new PartySeedDef("PTY-PARTNER-003", "ENTITY", "Pacific Trade Partners", "Pacific Trade Partners Pte Ltd", "PARTNER"),

                // 5-7. Seller ENTITY
                new PartySeedDef("PTY-SELLER-001", "ENTITY", "Apex Electronics Ltd", "Apex Electronics Global Corp", "SELLER"),
                new PartySeedDef("PTY-SELLER-002", "ENTITY", "Nordic Living Home Décor", "Nordic Living AB", "SELLER"),
                new PartySeedDef("PTY-SELLER-003", "ENTITY", "Artisan Fashion Collective", "Artisan Collective Ltd", "SELLER"),

                // 8-9. Creator ENTITY
                new PartySeedDef("PTY-CREATOR-001", "ENTITY", "TechVision Media Studio", "TechVision Media Inc.", "CREATOR"),
                new PartySeedDef("PTY-CREATOR-002", "ENTITY", "Urban Lifestyle Media", "Urban Lifestyle Productions Ltd", "CREATOR"),

                // 10-11. Influencer ENTITY
                new PartySeedDef("PTY-INFLUENCER-001", "ENTITY", "Apex Talent Management", "Apex Talent Management Inc.", "INFLUENCER"),
                new PartySeedDef("PTY-INFLUENCER-002", "ENTITY", "Velocity Media Talent", "Velocity Talent Agency LLC", "INFLUENCER"),

                // 12-19. PERSON Parties
                new PartySeedDef("PTY-PERSON-001", "PERSON", "Alice Smith", "Alice Jane Smith", "PARTNER"),
                new PartySeedDef("PTY-PERSON-002", "PERSON", "Bob Johnson", "Robert Johnson", "PARTNER"),
                new PartySeedDef("PTY-PERSON-003", "PERSON", "Charlie Davis", "Charles Davis", "SELLER"),
                new PartySeedDef("PTY-PERSON-004", "PERSON", "David Miller", "David Miller", "SELLER"),
                new PartySeedDef("PTY-PERSON-005", "PERSON", "Emma Clarke", "Emma Rose Clarke", "CREATOR"),
                new PartySeedDef("PTY-PERSON-006", "PERSON", "Frank Thomas", "Franklin Thomas", "CREATOR"),
                new PartySeedDef("PTY-PERSON-007", "PERSON", "Grace Holloway", "Grace Holloway", "INFLUENCER"),
                new PartySeedDef("PTY-PERSON-008", "PERSON", "Henry Foster", "Henry Foster", "INFLUENCER"),

                // 20-23. Customer PERSON Parties
                new PartySeedDef("PTY-CUST-001", "PERSON", "Olivia Carter", "Olivia Carter", "CUSTOMER"),
                new PartySeedDef("PTY-CUST-002", "PERSON", "Daniel Hughes", "Daniel Hughes", "CUSTOMER"),
                new PartySeedDef("PTY-CUST-003", "PERSON", "Priya Nair", "Priya Nair", "CUSTOMER"),
                new PartySeedDef("PTY-CUST-004", "PERSON", "Lucas Meyer", "Lucas Meyer", "CUSTOMER")
        );

        for (PartySeedDef def : parties) {
            Party party = partyRepository.findByReferenceId(def.referenceId).orElseGet(() -> {
                Party newParty = Party.builder()
                        .referenceId(def.referenceId)
                        .typeCode(def.typeCode)
                        .displayName(def.displayName)
                        .legalName(def.legalName)
                        .statusCode("ACTIVE")
                        .activeCode("ACTV")
                        .kycStatus("VERIFIED")
                        .workflowStep("COMPLETED")
                        .version(0L)
                        .build();
                return partyRepository.save(newParty);
            });

            // Ensure role is assigned
            if (!partyRoleRepository.hasActiveRole(party.getId(), def.roleCode)) {
                PartyRole role = PartyRole.builder()
                        .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_ROLE))
                        .partyId(party.getId())
                        .roleCode(def.roleCode)
                        .statusCode("ACTIVE")
                        .activeCode("ACTV")
                        .version(0L)
                        .build();
                partyRoleRepository.save(role);
                log.info("Assigned role {} to party {}", def.roleCode, party.getReferenceId());
            }
        }
    }

    private void seedPartyUsers() {
        List<PartyUserSeedDef> userLinks = List.of(
                new PartyUserSeedDef("PTY-PLATFORM-001", 1L, "USR202609000000000000000001", "OWNER"),
                new PartyUserSeedDef("PTY-PARTNER-001", 2L, "USR202609000000000000000002", "OWNER"),
                new PartyUserSeedDef("PTY-PARTNER-001", 3L, "USR202609000000000000000003", "MEMBER"),
                new PartyUserSeedDef("PTY-PARTNER-002", 4L, "USR202609000000000000000004", "OWNER"),
                new PartyUserSeedDef("PTY-SELLER-001", 5L, "USR202609000000000000000005", "OWNER"),
                new PartyUserSeedDef("PTY-SELLER-001", 6L, "USR202609000000000000000006", "MEMBER"),
                new PartyUserSeedDef("PTY-CREATOR-001", 7L, "USR202609000000000000000007", "OWNER"),
                new PartyUserSeedDef("PTY-INFLUENCER-001", 8L, "USR202609000000000000000008", "OWNER"),
                new PartyUserSeedDef("PTY-CUST-001", 9L, "USR202609000000000000000009", "OWNER")
        );

        for (PartyUserSeedDef link : userLinks) {
            partyRepository.findByReferenceId(link.partyRef).ifPresent(party -> {
                Optional<PartyUser> existing = partyUserRepository.findByPartyIdAndUserReferenceIdAndRelationCode(
                        party.getId(), link.userRef, link.relationCode);
                if (existing.isEmpty()) {
                    PartyUser pu = PartyUser.builder()
                            .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_USER))
                            .partyId(party.getId())
                            .userId(link.userId)
                            .userReferenceId(link.userRef)
                            .relationCode(link.relationCode)
                            .statusCode("ACTIVE")
                            .activeCode("ACTV")
                            .version(0L)
                            .build();
                    partyUserRepository.save(pu);
                    log.info("Linked user {} as {} to party {}", link.userRef, link.relationCode, link.partyRef);
                }
            });
        }
    }

    private void seedPartyRelationships() {
        List<PartyRelSeedDef> relations = List.of(
                // Platform Entity Management & Onboarding
                new PartyRelSeedDef("PTY-PLATFORM-001", "PLATFORM", "PTY-PARTNER-001", "PARTNER", "MANAGES"),
                new PartyRelSeedDef("PTY-PLATFORM-001", "PLATFORM", "PTY-PARTNER-002", "PARTNER", "MANAGES"),
                new PartyRelSeedDef("PTY-PLATFORM-001", "PLATFORM", "PTY-PARTNER-003", "PARTNER", "MANAGES"),
                new PartyRelSeedDef("PTY-PLATFORM-001", "PLATFORM", "PTY-SELLER-001", "SELLER", "ONBOARDS"),
                new PartyRelSeedDef("PTY-PLATFORM-001", "PLATFORM", "PTY-SELLER-002", "SELLER", "ONBOARDS"),
                new PartyRelSeedDef("PTY-PLATFORM-001", "PLATFORM", "PTY-SELLER-003", "SELLER", "ONBOARDS"),

                // Partner representation & alliances
                new PartyRelSeedDef("PTY-PARTNER-001", "PARTNER", "PTY-SELLER-001", "SELLER", "REPRESENTS"),
                new PartyRelSeedDef("PTY-PARTNER-001", "PARTNER", "PTY-CREATOR-001", "CREATOR", "REPRESENTS"),
                new PartyRelSeedDef("PTY-PARTNER-002", "PARTNER", "PTY-SELLER-002", "SELLER", "REPRESENTS"),
                new PartyRelSeedDef("PTY-PARTNER-003", "PARTNER", "PTY-SELLER-003", "SELLER", "PARTNERS_WITH"),

                // Seller commercial linkages
                new PartyRelSeedDef("PTY-SELLER-001", "SELLER", "PTY-CREATOR-001", "CREATOR", "PARTNERS_WITH"),
                new PartyRelSeedDef("PTY-SELLER-001", "SELLER", "PTY-INFLUENCER-001", "INFLUENCER", "COLLABORATES_WITH"),
                new PartyRelSeedDef("PTY-SELLER-002", "SELLER", "PTY-CREATOR-002", "CREATOR", "COLLABORATES_WITH"),
                new PartyRelSeedDef("PTY-CREATOR-001", "CREATOR", "PTY-INFLUENCER-001", "INFLUENCER", "COLLABORATES_WITH"),
                new PartyRelSeedDef("PTY-INFLUENCER-001", "INFLUENCER", "PTY-INFLUENCER-002", "INFLUENCER", "COLLABORATES_WITH"),

                // Supply to Customer
                new PartyRelSeedDef("PTY-SELLER-001", "SELLER", "PTY-CUST-001", "CUSTOMER", "SUPPLIES"),
                new PartyRelSeedDef("PTY-SELLER-002", "SELLER", "PTY-CUST-002", "CUSTOMER", "SUPPLIES"),

                // Individual Person to Entity Representation
                new PartyRelSeedDef("PTY-PERSON-001", "PARTNER", "PTY-PARTNER-001", "PARTNER", "REPRESENTS"),
                new PartyRelSeedDef("PTY-PERSON-003", "SELLER", "PTY-SELLER-001", "SELLER", "REPRESENTS"),
                new PartyRelSeedDef("PTY-PERSON-005", "CREATOR", "PTY-CREATOR-001", "CREATOR", "REPRESENTS"),
                new PartyRelSeedDef("PTY-PERSON-007", "INFLUENCER", "PTY-INFLUENCER-001", "INFLUENCER", "REPRESENTS")
        );

        for (PartyRelSeedDef def : relations) {
            Optional<Party> fromOpt = partyRepository.findByReferenceId(def.fromRef);
            Optional<Party> toOpt = partyRepository.findByReferenceId(def.toRef);

            if (fromOpt.isPresent() && toOpt.isPresent()) {
                Party from = fromOpt.get();
                Party to = toOpt.get();

                Optional<PartyRelation> existing = partyRelationRepository.findActiveRelationship(
                        from.getId(), def.fromRole, to.getId(), def.toRole, def.relCode);

                if (existing.isEmpty()) {
                    PartyRelation rel = PartyRelation.builder()
                            .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_RELATION))
                            .fromPartyId(from.getId())
                            .fromRoleCode(def.fromRole)
                            .toPartyId(to.getId())
                            .toRoleCode(def.toRole)
                            .relationCode(def.relCode)
                            .effectiveFrom(Instant.now())
                            .statusCode("ACTIVE")
                            .activeCode("ACTV")
                            .version(0L)
                            .build();
                    partyRelationRepository.save(rel);
                    log.info("Seeded relationship: {} ({}) -> {} ({}) via {}",
                            def.fromRef, def.fromRole, def.toRef, def.toRole, def.relCode);
                }
            }
        }
    }

    private record PartySeedDef(String referenceId, String typeCode, String displayName, String legalName, String roleCode) {}
    private record PartyUserSeedDef(String partyRef, Long userId, String userRef, String relationCode) {}
    private record PartyRelSeedDef(String fromRef, String fromRole, String toRef, String toRole, String relCode) {}
}
