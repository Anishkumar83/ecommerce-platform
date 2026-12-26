package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.dto.request.CreatePartyRelationRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationDetailRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationSearchRequest;
import com.ecommerce.platform.party.dto.request.PartyRelationStatusRequest;
import com.ecommerce.platform.party.dto.request.ValidatePartyRelationRequest;
import com.ecommerce.platform.party.dto.response.PartyRelationResponse;
import com.ecommerce.platform.party.exception.InvalidRelationshipException;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.party.repository.PartyRelationRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import com.ecommerce.platform.party.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Setter
@NoArgsConstructor
public class PartyRelationServiceImpl implements PartyRelationService {

    private PartyRepository partyRepository;
    private PartyRoleRepository partyRoleRepository;
    private PartyRelationRepository partyRelationRepository;
    private PartyAuditService partyAuditService;

    @Override
    @Transactional
    public PartyRelationResponse createRelation(CreatePartyRelationRequest request) {
        log.info("Creating relation {} between party {} ({}) and party {} ({})",
                request.getRelationCode(), request.getFromPartyReferenceId(), request.getFromRoleCode(),
                request.getToPartyReferenceId(), request.getToRoleCode());

        // Validate parties
        Party fromParty = partyRepository.findByReferenceId(request.getFromPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Source party not found: " + request.getFromPartyReferenceId()));

        Party toParty = partyRepository.findByReferenceId(request.getToPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Target party not found: " + request.getToPartyReferenceId()));

        // Self-relation check
        if (fromParty.getId().equals(toParty.getId()) && request.getFromRoleCode().equalsIgnoreCase(request.getToRoleCode())) {
            throw new InvalidRelationshipException("A party cannot create a relationship to itself in the same role capacity.");
        }

        // Validate roles
        boolean fromHasRole = partyRoleRepository.hasActiveRole(fromParty.getId(), request.getFromRoleCode());
        if (!fromHasRole) {
            throw new InvalidRelationshipException("Source party does not actively possess role: " + request.getFromRoleCode());
        }

        boolean toHasRole = partyRoleRepository.hasActiveRole(toParty.getId(), request.getToRoleCode());
        if (!toHasRole) {
            throw new InvalidRelationshipException("Target party does not actively possess role: " + request.getToRoleCode());
        }

        // Date validation
        Instant effectiveFrom = request.getEffectiveFrom() != null ? request.getEffectiveFrom() : Instant.now();
        if (request.getEffectiveTo() != null && request.getEffectiveTo().isBefore(effectiveFrom)) {
            throw new InvalidRelationshipException("Effective to date cannot precede effective from date.");
        }

        // Duplicate active relation check
        Optional<PartyRelation> existing = partyRelationRepository.findActiveRelationship(
                fromParty.getId(), request.getFromRoleCode(),
                toParty.getId(), request.getToRoleCode(),
                request.getRelationCode());

        if (existing.isPresent()) {
            throw new ResourceAlreadyExistsException("An active relationship of type " + request.getRelationCode() +
                    " already exists between these parties in these specified roles.");
        }

        PartyRelation relation = PartyRelation.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_RELATION))
                .fromPartyId(fromParty.getId())
                .fromRoleCode(request.getFromRoleCode())
                .toPartyId(toParty.getId())
                .toRoleCode(request.getToRoleCode())
                .relationCode(request.getRelationCode())
                .effectiveFrom(effectiveFrom)
                .effectiveTo(request.getEffectiveTo())
                .metadata(request.getMetadata())
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .version(0L)
                .build();

        PartyRelation saved = partyRelationRepository.save(relation);

        partyAuditService.logEvent(fromParty.getId(), "RELATION_CREATED",
                "Relationship created: " + request.getRelationCode() + " with " + toParty.getDisplayName(),
                "PARTY_RELATION", saved.getReferenceId(), "SYSTEM", "REST_API", null, saved, List.of("all"));

        return mapToResponse(saved, fromParty, toParty);
    }

    @Override
    @Transactional
    public PartyRelationResponse updateStatus(PartyRelationStatusRequest request) {
        PartyRelation relation = partyRelationRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party relation not found: " + request.getReferenceId()));

        if ("INACTIVE".equalsIgnoreCase(request.getStatusCode())) {
            partyRelationRepository.deactivate(relation.getId(), request.getVersion());
            relation.setStatusCode("INACTIVE");
            relation.setActiveCode("INACTV");
            relation.setEffectiveTo(Instant.now());
        } else {
            partyRelationRepository.updateStatus(relation.getId(), "ACTIVE", "ACTV", request.getVersion());
            relation.setStatusCode("ACTIVE");
            relation.setActiveCode("ACTV");
        }

        Party fromParty = partyRepository.findById(relation.getFromPartyId()).orElse(null);
        Party toParty = partyRepository.findById(relation.getToPartyId()).orElse(null);

        partyAuditService.logEvent(relation.getFromPartyId(), "RELATION_STATUS_CHANGED",
                "Relationship status updated to " + request.getStatusCode(),
                "PARTY_RELATION", relation.getReferenceId(), "SYSTEM", "REST_API", null, relation, List.of("statusCode", "activeCode"));

        return mapToResponse(relation, fromParty, toParty);
    }

    @Override
    public PartyRelationResponse getDetail(PartyRelationDetailRequest request) {
        PartyRelation relation = partyRelationRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party relation not found: " + request.getReferenceId()));

        Party fromParty = partyRepository.findById(relation.getFromPartyId()).orElse(null);
        Party toParty = partyRepository.findById(relation.getToPartyId()).orElse(null);

        return mapToResponse(relation, fromParty, toParty);
    }

    @Override
    public PageResult<PartyRelationResponse> searchRelations(PartyRelationSearchRequest request) {
        Long partyId = null;
        if (request.getPartyReferenceId() != null && !request.getPartyReferenceId().isBlank()) {
            Optional<Party> p = partyRepository.findByReferenceId(request.getPartyReferenceId());
            if (p.isPresent()) {
                partyId = p.get().getId();
            } else {
                return new PageResult<>(List.of(), request.getPage(), request.getSize(), 0L);
            }
        }

        PageResult<PartyRelation> result = partyRelationRepository.search(request, partyId);
        List<PartyRelationResponse> dtos = result.getContent().stream()
                .map(r -> {
                    Party from = partyRepository.findById(r.getFromPartyId()).orElse(null);
                    Party to = partyRepository.findById(r.getToPartyId()).orElse(null);
                    return mapToResponse(r, from, to);
                })
                .toList();

        return new PageResult<>(dtos, result.getPage(), result.getSize(), result.getTotalElements());
    }

    @Override
    public Map<String, Object> validateRelation(ValidatePartyRelationRequest request) {
        Map<String, Object> validation = new HashMap<>();
        boolean valid = true;
        StringBuilder issues = new StringBuilder();

        Optional<Party> fromParty = partyRepository.findByReferenceId(request.getFromPartyReferenceId());
        if (fromParty.isEmpty()) {
            valid = false;
            issues.append("Source party does not exist. ");
        } else if (!partyRoleRepository.hasActiveRole(fromParty.get().getId(), request.getFromRoleCode())) {
            valid = false;
            issues.append("Source party does not hold role '").append(request.getFromRoleCode()).append("'. ");
        }

        Optional<Party> toParty = partyRepository.findByReferenceId(request.getToPartyReferenceId());
        if (toParty.isEmpty()) {
            valid = false;
            issues.append("Target party does not exist. ");
        } else if (!partyRoleRepository.hasActiveRole(toParty.get().getId(), request.getToRoleCode())) {
            valid = false;
            issues.append("Target party does not hold role '").append(request.getToRoleCode()).append("'. ");
        }

        if (fromParty.isPresent() && toParty.isPresent() && fromParty.get().getId().equals(toParty.get().getId())
                && request.getFromRoleCode().equalsIgnoreCase(request.getToRoleCode())) {
            valid = false;
            issues.append("Self-relations in identical roles are disallowed. ");
        }

        validation.put("valid", valid);
        validation.put("issues", issues.toString().trim());
        return validation;
    }

    private PartyRelationResponse mapToResponse(PartyRelation r, Party fromParty, Party toParty) {
        return PartyRelationResponse.builder()
                .referenceId(r.getReferenceId())
                .fromPartyReferenceId(fromParty != null ? fromParty.getReferenceId() : null)
                .fromPartyName(fromParty != null ? fromParty.getDisplayName() : null)
                .fromRoleCode(r.getFromRoleCode())
                .toPartyReferenceId(toParty != null ? toParty.getReferenceId() : null)
                .toPartyName(toParty != null ? toParty.getDisplayName() : null)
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
