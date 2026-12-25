package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.dto.request.AssignPartyRoleRequest;
import com.ecommerce.platform.party.dto.request.RevokePartyRoleRequest;
import com.ecommerce.platform.party.dto.response.PartyRoleResponse;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import com.ecommerce.platform.party.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Slf4j
@Setter
@NoArgsConstructor
public class PartyRoleServiceImpl implements PartyRoleService {

    private PartyRepository partyRepository;
    private PartyRoleRepository partyRoleRepository;
    private PartyAuditService partyAuditService;

    @Override
    @Transactional
    public PartyRoleResponse assignRole(AssignPartyRoleRequest request) {
        log.info("Assigning role {} to party {}", request.getRoleCode(), request.getPartyReferenceId());

        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        Optional<PartyRole> existing = partyRoleRepository.findByPartyIdAndRoleCode(party.getId(), request.getRoleCode());
        if (existing.isPresent()) {
            PartyRole r = existing.get();
            if ("ACTV".equalsIgnoreCase(r.getActiveCode())) {
                throw new ResourceAlreadyExistsException("Party already has active role: " + request.getRoleCode());
            }
            // Reactivate previously inactive role
            partyRoleRepository.updateStatus(r.getId(), "ACTIVE", "ACTV", r.getVersion());
            r.setActiveCode("ACTV");
            r.setStatusCode("ACTIVE");
            partyAuditService.logEvent(party.getId(), "ROLE_REACTIVATED", "Party role reactivated", "PARTY_ROLE",
                    r.getReferenceId(), "SYSTEM", "REST_API", null, r, List.of("activeCode", "statusCode"));
            return mapToResponse(r, party.getReferenceId());
        }

        PartyRole newRole = PartyRole.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_ROLE))
                .partyId(party.getId())
                .roleCode(request.getRoleCode())
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .version(0L)
                .build();

        PartyRole saved = partyRoleRepository.save(newRole);

        partyAuditService.logEvent(party.getId(), "ROLE_ASSIGNED", "Party role assigned: " + request.getRoleCode(),
                "PARTY_ROLE", saved.getReferenceId(), "SYSTEM", "REST_API", null, saved, List.of("all"));

        return mapToResponse(saved, party.getReferenceId());
    }

    @Override
    @Transactional
    public PartyRoleResponse revokeRole(RevokePartyRoleRequest request) {
        log.info("Revoking role {} from party {}", request.getRoleCode(), request.getPartyReferenceId());

        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        PartyRole role = partyRoleRepository.findByPartyIdAndRoleCode(party.getId(), request.getRoleCode())
                .orElseThrow(() -> new PartyNotFoundException("Party role not found: " + request.getRoleCode()));

        partyRoleRepository.updateStatus(role.getId(), "INACTIVE", "INACTV", role.getVersion());
        role.setStatusCode("INACTIVE");
        role.setActiveCode("INACTV");

        partyAuditService.logEvent(party.getId(), "ROLE_REVOKED", "Party role revoked: " + request.getRoleCode(),
                "PARTY_ROLE", role.getReferenceId(), "SYSTEM", "REST_API", null, role, List.of("activeCode", "statusCode"));

        return mapToResponse(role, party.getReferenceId());
    }

    @Override
    public List<PartyRoleResponse> getPartyRoles(String partyReferenceId) {
        Party party = partyRepository.findByReferenceId(partyReferenceId)
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + partyReferenceId));

        return partyRoleRepository.findByPartyId(party.getId()).stream()
                .map(r -> mapToResponse(r, partyReferenceId))
                .toList();
    }

    @Override
    public List<PartyRoleResponse> getActivePartyRoles(String partyReferenceId) {
        Party party = partyRepository.findByReferenceId(partyReferenceId)
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + partyReferenceId));

        return partyRoleRepository.findActiveByPartyId(party.getId()).stream()
                .map(r -> mapToResponse(r, partyReferenceId))
                .toList();
    }

    private PartyRoleResponse mapToResponse(PartyRole role, String partyReferenceId) {
        return PartyRoleResponse.builder()
                .referenceId(role.getReferenceId())
                .partyReferenceId(partyReferenceId)
                .roleCode(role.getRoleCode())
                .statusCode(role.getStatusCode())
                .activeCode(role.getActiveCode())
                .createdAt(role.getCreatedAt())
                .updatedAt(role.getUpdatedAt())
                .build();
    }
}
