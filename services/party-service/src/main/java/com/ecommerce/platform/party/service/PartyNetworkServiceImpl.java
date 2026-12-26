package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.domain.PartyUser;
import com.ecommerce.platform.party.dto.network.NetworkEdgeDto;
import com.ecommerce.platform.party.dto.network.NetworkNodeDto;
import com.ecommerce.platform.party.dto.network.OnboardPartyRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkDetailResponse;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchRequest;
import com.ecommerce.platform.party.dto.network.PartyNetworkSearchResponse;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationRequest;
import com.ecommerce.platform.party.dto.network.ValidateNetworkRelationResponse;
import com.ecommerce.platform.party.dto.request.PartyDetailRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationSearchRequest;
import com.ecommerce.platform.party.dto.response.PartyRelationResponse;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.dto.response.PartyRoleResponse;
import com.ecommerce.platform.party.dto.response.PartyUserResponse;
import com.ecommerce.platform.party.exception.InvalidRelationshipException;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.repository.PartyContactRepository;
import com.ecommerce.platform.party.repository.PartyRelationRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import com.ecommerce.platform.party.repository.PartyUserRepository;
import com.ecommerce.platform.party.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Queue;
import java.util.Set;

@Slf4j
@Setter
@NoArgsConstructor
public class PartyNetworkServiceImpl implements PartyNetworkService {

    private PartyRepository partyRepository;
    private PartyRoleRepository partyRoleRepository;
    private PartyUserRepository partyUserRepository;
    private PartyRelationRepository partyRelationRepository;
    private PartyContactRepository partyContactRepository;
    private PartyAuditService partyAuditService;
    private PartyService partyService;

    // Centralized semantic validation rules: (fromRole + "_" + relationCode) -> allowed toRoles
    private static final Map<String, Set<String>> VALID_RELATION_RULES = Map.of(
            "PLATFORM_MANAGES", Set.of("PARTNER"),
            "PLATFORM_ONBOARDS", Set.of("PARTNER", "SELLER", "CREATOR", "INFLUENCER", "CUSTOMER"),
            "PARTNER_REPRESENTS", Set.of("SELLER", "CREATOR", "INFLUENCER", "PARTNER"),
            "PARTNER_PARTNERS_WITH", Set.of("SELLER", "PARTNER", "CREATOR"),
            "PARTNER_MANAGES", Set.of("SELLER", "CREATOR"),
            "SELLER_PARTNERS_WITH", Set.of("CREATOR", "SELLER", "PARTNER"),
            "SELLER_COLLABORATES_WITH", Set.of("INFLUENCER", "CREATOR", "SELLER"),
            "SELLER_SUPPLIES", Set.of("CUSTOMER", "SELLER", "PARTNER"),
            "CREATOR_COLLABORATES_WITH", Set.of("INFLUENCER", "SELLER", "CREATOR"),
            "INFLUENCER_COLLABORATES_WITH", Set.of("INFLUENCER", "SELLER", "CREATOR")
    );

    @Override
    public PartyNetworkSearchResponse searchNetwork(PartyNetworkSearchRequest request) {
        log.info("Searching party network graph: pivot={}, role={}, rel={}, dir={}, depth={}",
                request.getPartyReferenceId(), request.getRoleCode(), request.getRelationCode(),
                request.getDirection(), request.getDepth());

        int maxDepth = (request.getDepth() != null && request.getDepth() >= 1 && request.getDepth() <= 5)
                ? request.getDepth()
                : 2;

        String direction = (request.getDirection() != null && !request.getDirection().isBlank())
                ? request.getDirection().toUpperCase()
                : "BOTH";

        Map<Long, NetworkNodeDto> nodeMap = new LinkedHashMap<>();
        Map<String, NetworkEdgeDto> edgeMap = new LinkedHashMap<>();

        if (request.getPartyReferenceId() != null && !request.getPartyReferenceId().isBlank()) {
            // Traversal from specific pivot party
            Optional<Party> pivotOpt = partyRepository.findByReferenceId(request.getPartyReferenceId().trim());
            if (pivotOpt.isPresent()) {
                traverseFromParty(pivotOpt.get().getId(), maxDepth, direction, request, nodeMap, edgeMap);
            }
        } else {
            // Traversal for ecosystem: Start from Platform Root Entity or explore all relationships
            Optional<Party> platformOpt = partyRepository.findByReferenceId("PTY-PLATFORM-001");
            if (platformOpt.isPresent()) {
                traverseFromParty(platformOpt.get().getId(), maxDepth, direction, request, nodeMap, edgeMap);
            }

            // Also load any remaining active relationships up to 200 items to give full topology view
            loadBroadNetworkRelations(request, nodeMap, edgeMap);
        }

        return PartyNetworkSearchResponse.builder()
                .nodes(new ArrayList<>(nodeMap.values()))
                .edges(new ArrayList<>(edgeMap.values()))
                .totalNodes(nodeMap.size())
                .totalEdges(edgeMap.size())
                .build();
    }

    private void traverseFromParty(Long startPartyId, int maxDepth, String direction,
                                   PartyNetworkSearchRequest filter,
                                   Map<Long, NetworkNodeDto> nodeMap,
                                   Map<String, NetworkEdgeDto> edgeMap) {
        Set<Long> visitedParties = new HashSet<>();
        Queue<long[]> queue = new ArrayDeque<>(); // [partyId, currentDepth]

        queue.add(new long[]{startPartyId, 0});
        visitedParties.add(startPartyId);
        addNodeIfAbsent(startPartyId, nodeMap);

        while (!queue.isEmpty()) {
            long[] current = queue.poll();
            long partyId = current[0];
            int currentDepth = (int) current[1];

            if (currentDepth >= maxDepth) {
                continue;
            }

            List<PartyRelation> relationsToExamine = new ArrayList<>();
            if ("OUTGOING".equals(direction) || "BOTH".equals(direction)) {
                relationsToExamine.addAll(partyRelationRepository.findByFromPartyId(partyId));
            }
            if ("INCOMING".equals(direction) || "BOTH".equals(direction)) {
                relationsToExamine.addAll(partyRelationRepository.findByToPartyId(partyId));
            }

            for (PartyRelation rel : relationsToExamine) {
                // Apply filters
                if (filter.getRelationCode() != null && !filter.getRelationCode().isBlank()
                        && !rel.getRelationCode().equalsIgnoreCase(filter.getRelationCode().trim())) {
                    continue;
                }
                if (filter.getStatusCode() != null && !filter.getStatusCode().isBlank()
                        && !rel.getStatusCode().equalsIgnoreCase(filter.getStatusCode().trim())) {
                    continue;
                }

                addEdge(rel, edgeMap, nodeMap);

                long nextPartyId = rel.getFromPartyId().equals(partyId) ? rel.getToPartyId() : rel.getFromPartyId();
                addNodeIfAbsent(nextPartyId, nodeMap);

                if (!visitedParties.contains(nextPartyId)) {
                    visitedParties.add(nextPartyId);
                    queue.add(new long[]{nextPartyId, currentDepth + 1});
                }
            }
        }
    }

    private void loadBroadNetworkRelations(PartyNetworkSearchRequest filter,
                                           Map<Long, NetworkNodeDto> nodeMap,
                                           Map<String, NetworkEdgeDto> edgeMap) {
        PartyRelationSearchRequest searchReq = new PartyRelationSearchRequest();
        searchReq.setPage(0);
        searchReq.setSize(150);
        if (filter.getRelationCode() != null) searchReq.setRelationCode(filter.getRelationCode());
        if (filter.getStatusCode() != null) searchReq.setStatusCode(filter.getStatusCode());
        else searchReq.setStatusCode("ACTIVE");

        var pagedRelations = partyRelationRepository.search(searchReq, null);
        for (PartyRelation rel : pagedRelations.getContent()) {
            addEdge(rel, edgeMap, nodeMap);
            addNodeIfAbsent(rel.getFromPartyId(), nodeMap);
            addNodeIfAbsent(rel.getToPartyId(), nodeMap);
        }
    }

    private void addEdge(PartyRelation rel, Map<String, NetworkEdgeDto> edgeMap, Map<Long, NetworkNodeDto> nodeMap) {
        if (edgeMap.containsKey(rel.getReferenceId())) {
            return;
        }

        Party from = partyRepository.findById(rel.getFromPartyId()).orElse(null);
        Party to = partyRepository.findById(rel.getToPartyId()).orElse(null);

        NetworkEdgeDto edge = NetworkEdgeDto.builder()
                .referenceId(rel.getReferenceId())
                .fromPartyReferenceId(from != null ? from.getReferenceId() : "ID-" + rel.getFromPartyId())
                .fromPartyName(from != null ? from.getDisplayName() : "Unknown")
                .fromRoleCode(rel.getFromRoleCode())
                .toPartyReferenceId(to != null ? to.getReferenceId() : "ID-" + rel.getToPartyId())
                .toPartyName(to != null ? to.getDisplayName() : "Unknown")
                .toRoleCode(rel.getToRoleCode())
                .relationCode(rel.getRelationCode())
                .statusCode(rel.getStatusCode())
                .effectiveFrom(rel.getEffectiveFrom())
                .effectiveTo(rel.getEffectiveTo())
                .metadata(rel.getMetadata())
                .build();

        edgeMap.put(rel.getReferenceId(), edge);
    }

    private void addNodeIfAbsent(Long partyId, Map<Long, NetworkNodeDto> nodeMap) {
        if (nodeMap.containsKey(partyId)) {
            return;
        }

        partyRepository.findById(partyId).ifPresent(p -> {
            List<PartyRole> roles = partyRoleRepository.findByPartyId(p.getId());
            List<String> roleCodes = roles.stream().map(PartyRole::getRoleCode).toList();
            String primaryRole = roleCodes.isEmpty() ? "MEMBER" : roleCodes.get(0);

            int userCount = partyUserRepository.findByPartyId(p.getId()).size();
            int inCount = partyRelationRepository.findByToPartyId(p.getId()).size();
            int outCount = partyRelationRepository.findByFromPartyId(p.getId()).size();

            NetworkNodeDto node = NetworkNodeDto.builder()
                    .referenceId(p.getReferenceId())
                    .displayName(p.getDisplayName())
                    .legalName(p.getLegalName())
                    .typeCode(p.getTypeCode())
                    .primaryRole(primaryRole)
                    .allRoles(roleCodes)
                    .statusCode(p.getStatusCode())
                    .kycStatus(p.getKycStatus())
                    .userCount(userCount)
                    .incomingRelationCount(inCount)
                    .outgoingRelationCount(outCount)
                    .build();

            nodeMap.put(partyId, node);
        });
    }

    @Override
    public PartyNetworkDetailResponse getNetworkDetail(PartyNetworkDetailRequest request) {
        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId().trim())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        PartyResponse detail = partyService.getPartyDetail(PartyDetailRequest.builder()
                .referenceId(party.getReferenceId())
                .build());

        List<PartyRelation> outRels = partyRelationRepository.findByFromPartyId(party.getId());
        List<PartyRelation> inRels = partyRelationRepository.findByToPartyId(party.getId());

        List<PartyRelationResponse> outResponses = outRels.stream()
                .map(r -> mapRelationToResponse(r, party, partyRepository.findById(r.getToPartyId()).orElse(null)))
                .toList();

        List<PartyRelationResponse> inResponses = inRels.stream()
                .map(r -> mapRelationToResponse(r, partyRepository.findById(r.getFromPartyId()).orElse(null), party))
                .toList();

        Set<Long> connectedIds = new HashSet<>();
        outRels.forEach(r -> connectedIds.add(r.getToPartyId()));
        inRels.forEach(r -> connectedIds.add(r.getFromPartyId()));

        return PartyNetworkDetailResponse.builder()
                .party(detail)
                .roles(detail.getRoles())
                .users(detail.getUsers())
                .outgoingRelations(outResponses)
                .incomingRelations(inResponses)
                .directConnectedPartyCount(connectedIds.size())
                .totalRelationsCount(outRels.size() + inRels.size())
                .build();
    }

    @Override
    public ValidateNetworkRelationResponse validateRelation(ValidateNetworkRelationRequest request) {
        String fromRef = request.getFromPartyReferenceId() != null ? request.getFromPartyReferenceId().trim() : "";
        String toRef = request.getToPartyReferenceId() != null ? request.getToPartyReferenceId().trim() : "";
        String fromRole = request.getFromRoleCode() != null ? request.getFromRoleCode().trim().toUpperCase() : "";
        String toRole = request.getToRoleCode() != null ? request.getToRoleCode().trim().toUpperCase() : "";
        String relCode = request.getRelationCode() != null ? request.getRelationCode().trim().toUpperCase() : "";

        StringBuilder issues = new StringBuilder();

        // 1. Check self-relation
        if (fromRef.equalsIgnoreCase(toRef)) {
            issues.append("Self-relationships are prohibited by platform policy. ");
        }

        // 2. Validate source party
        Optional<Party> fromPartyOpt = partyRepository.findByReferenceId(fromRef);
        if (fromPartyOpt.isEmpty()) {
            issues.append("Source party '").append(fromRef).append("' does not exist. ");
        } else if (!partyRoleRepository.hasActiveRole(fromPartyOpt.get().getId(), fromRole)) {
            issues.append("Source party does not hold active role '").append(fromRole).append("'. ");
        }

        // 3. Validate target party
        Optional<Party> toPartyOpt = partyRepository.findByReferenceId(toRef);
        if (toPartyOpt.isEmpty()) {
            issues.append("Target party '").append(toRef).append("' does not exist. ");
        } else if (!partyRoleRepository.hasActiveRole(toPartyOpt.get().getId(), toRole)) {
            issues.append("Target party does not hold active role '").append(toRole).append("'. ");
        }

        // 4. Semantic matrix validation
        String ruleKey = fromRole + "_" + relCode;
        boolean isCorporateOwnership = ("OWNS".equals(relCode) || "SUBSIDIARY_OF".equals(relCode))
                && fromPartyOpt.isPresent() && "ENTITY".equals(fromPartyOpt.get().getTypeCode())
                && toPartyOpt.isPresent() && "ENTITY".equals(toPartyOpt.get().getTypeCode());

        boolean isPersonRepresentation = "REPRESENTS".equals(relCode)
                && fromPartyOpt.isPresent() && "PERSON".equals(fromPartyOpt.get().getTypeCode())
                && toPartyOpt.isPresent() && "ENTITY".equals(toPartyOpt.get().getTypeCode())
                && fromRole.equals(toRole);

        Set<String> allowedTargets = VALID_RELATION_RULES.getOrDefault(ruleKey, Collections.emptySet());
        if (!allowedTargets.contains(toRole) && !isCorporateOwnership && !isPersonRepresentation) {
            issues.append(String.format("Invalid relationship semantics: %s cannot create '%s' linkage to %s. ",
                    fromRole, relCode, toRole));
        }

        // 5. Existing active duplicate check
        if (fromPartyOpt.isPresent() && toPartyOpt.isPresent() && issues.isEmpty()) {
            Optional<PartyRelation> existing = partyRelationRepository.findActiveRelationship(
                    fromPartyOpt.get().getId(), fromRole,
                    toPartyOpt.get().getId(), toRole,
                    relCode);
            if (existing.isPresent()) {
                issues.append("An active relationship of type '").append(relCode)
                        .append("' already exists between these parties. ");
            }
        }

        List<String> allowedRelations = findAllowedRelationsForRole(fromRole, toRole);
        boolean valid = issues.isEmpty();

        return ValidateNetworkRelationResponse.builder()
                .valid(valid)
                .issues(valid ? null : issues.toString().trim())
                .allowedRelations(allowedRelations)
                .build();
    }

    private List<String> findAllowedRelationsForRole(String fromRole, String toRole) {
        List<String> matches = new ArrayList<>();
        VALID_RELATION_RULES.forEach((k, v) -> {
            String[] parts = k.split("_", 2);
            if (parts.length == 2 && parts[0].equals(fromRole) && v.contains(toRole)) {
                matches.add(parts[1]);
            }
        });
        matches.add("OWNS");
        matches.add("SUBSIDIARY_OF");
        return matches;
    }

    @Override
    @Transactional
    public PartyResponse onboardParty(OnboardPartyRequest request) {
        log.info("Onboarding party: name={}, type={}, role={}", request.getPartyName(), request.getPartyType(), request.getRoleCode());

        String partyRef = ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY);
        Party party = Party.builder()
                .referenceId(partyRef)
                .typeCode(request.getPartyType().toUpperCase())
                .displayName(request.getPartyName())
                .legalName(request.getPartyName())
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .kycStatus("VERIFIED")
                .workflowStep("COMPLETED")
                .version(0L)
                .build();

        Party savedParty = partyRepository.save(party);

        // Assign business role
        PartyRole role = PartyRole.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_ROLE))
                .partyId(savedParty.getId())
                .roleCode(request.getRoleCode().toUpperCase())
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .version(0L)
                .build();
        partyRoleRepository.save(role);

        // Associate admin user if provided
        if (request.getAdminUserReferenceId() != null && !request.getAdminUserReferenceId().isBlank()) {
            PartyUser partyUser = PartyUser.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_USER))
                    .partyId(savedParty.getId())
                    .userId(1L)
                    .userReferenceId(request.getAdminUserReferenceId())
                    .relationCode("OWNER")
                    .statusCode("ACTIVE")
                    .activeCode("ACTV")
                    .version(0L)
                    .build();
            partyUserRepository.save(partyUser);
        }

        // Establish linkage to Root Platform Entity
        Optional<Party> platformOpt = partyRepository.findByReferenceId("PTY-PLATFORM-001");
        if (platformOpt.isPresent() && !savedParty.getId().equals(platformOpt.get().getId())) {
            String platformRel = (request.getRelationWithPlatform() != null && !request.getRelationWithPlatform().isBlank())
                    ? request.getRelationWithPlatform().toUpperCase()
                    : "ONBOARDS";

            PartyRelation rootRelation = PartyRelation.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_RELATION))
                    .fromPartyId(platformOpt.get().getId())
                    .fromRoleCode("PLATFORM")
                    .toPartyId(savedParty.getId())
                    .toRoleCode(request.getRoleCode().toUpperCase())
                    .relationCode(platformRel)
                    .effectiveFrom(Instant.now())
                    .statusCode("ACTIVE")
                    .activeCode("ACTV")
                    .version(0L)
                    .build();
            partyRelationRepository.save(rootRelation);
        }

        // Establish parent partner linkage if specified
        if (request.getParentPartnerReferenceId() != null && !request.getParentPartnerReferenceId().isBlank()) {
            partyRepository.findByReferenceId(request.getParentPartnerReferenceId().trim()).ifPresent(parentPartner -> {
                PartyRelation partnerRel = PartyRelation.builder()
                        .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_RELATION))
                        .fromPartyId(parentPartner.getId())
                        .fromRoleCode("PARTNER")
                        .toPartyId(savedParty.getId())
                        .toRoleCode(request.getRoleCode().toUpperCase())
                        .relationCode("REPRESENTS")
                        .effectiveFrom(Instant.now())
                        .statusCode("ACTIVE")
                        .activeCode("ACTV")
                        .version(0L)
                        .build();
                partyRelationRepository.save(partnerRel);
            });
        }

        // Contact info
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            PartyContact contact = PartyContact.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_CONTACT))
                    .partyId(savedParty.getId())
                    .contactType("EMAIL")
                    .contactValue(request.getEmail())
                    .isPrimary(true)
                    .isVerified(true)
                    .statusCode("ACTIVE")
                    .activeCode("ACTV")
                    .version(0L)
                    .build();
            partyContactRepository.save(contact);
        }

        partyAuditService.logEvent(savedParty.getId(), "PARTY_ONBOARDED",
                "Party successfully onboarded into platform network",
                "PARTY", savedParty.getReferenceId(), "SYSTEM", "REST_API", null, savedParty, List.of("all"));

        return partyService.getPartyDetail(PartyDetailRequest.builder().referenceId(savedParty.getReferenceId()).build());
    }

    private PartyRelationResponse mapRelationToResponse(PartyRelation r, Party from, Party to) {
        return PartyRelationResponse.builder()
                .referenceId(r.getReferenceId())
                .fromPartyReferenceId(from != null ? from.getReferenceId() : null)
                .fromPartyName(from != null ? from.getDisplayName() : null)
                .fromRoleCode(r.getFromRoleCode())
                .toPartyReferenceId(to != null ? to.getReferenceId() : null)
                .toPartyName(to != null ? to.getDisplayName() : null)
                .toRoleCode(r.getToRoleCode())
                .relationCode(r.getRelationCode())
                .effectiveFrom(r.getEffectiveFrom())
                .effectiveTo(r.getEffectiveTo())
                .metadata(r.getMetadata())
                .statusCode(r.getStatusCode())
                .activeCode(r.getActiveCode())
                .version(r.getVersion())
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .build();
    }
}
