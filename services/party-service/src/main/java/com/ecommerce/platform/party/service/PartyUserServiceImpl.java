package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.client.IdentityClient;
import com.ecommerce.platform.party.client.IdentityUserSummary;
import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyUser;
import com.ecommerce.platform.party.dto.request.AssociatePartyUserRequest;
import com.ecommerce.platform.party.dto.request.PartyUserSearchRequest;
import com.ecommerce.platform.party.dto.request.UnassociatePartyUserRequest;
import com.ecommerce.platform.party.dto.response.PartyUserResponse;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyUserRepository;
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
public class PartyUserServiceImpl implements PartyUserService {

    private PartyRepository partyRepository;
    private PartyUserRepository partyUserRepository;
    private IdentityClient identityClient;
    private PartyAuditService partyAuditService;

    @Override
    @Transactional
    public PartyUserResponse associateUser(AssociatePartyUserRequest request) {
        log.info("Associating user {} with party {} [relation={}]",
                request.getUserReferenceId(), request.getPartyReferenceId(), request.getRelationCode());

        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        // Resolve external IAM user via IdentityClient
        IdentityUserSummary userSummary = identityClient.getUserByReferenceId(request.getUserReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("IAM User not found: " + request.getUserReferenceId()));

        Optional<PartyUser> existing = partyUserRepository.findByPartyIdAndUserReferenceIdAndRelationCode(
                party.getId(), userSummary.getReferenceId(), request.getRelationCode());

        if (existing.isPresent()) {
            PartyUser pu = existing.get();
            if ("ACTV".equalsIgnoreCase(pu.getActiveCode())) {
                throw new ResourceAlreadyExistsException("User is already associated with this party in this capacity.");
            }
            partyUserRepository.updateStatus(pu.getId(), "ACTIVE", "ACTV", pu.getVersion());
            pu.setActiveCode("ACTV");
            pu.setStatusCode("ACTIVE");

            partyAuditService.logEvent(party.getId(), "USER_REACTIVATED", "Party user association reactivated",
                    "PARTY_USER", pu.getReferenceId(), "SYSTEM", "REST_API", null, pu, List.of("activeCode", "statusCode"));

            return mapToResponse(pu, party.getReferenceId(), userSummary.getUsername(), userSummary.getEmail());
        }

        PartyUser newPu = PartyUser.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_USER))
                .partyId(party.getId())
                .userId(userSummary.getId())
                .userReferenceId(userSummary.getReferenceId())
                .relationCode(request.getRelationCode())
                .statusCode("ACTIVE")
                .activeCode("ACTV")
                .version(0L)
                .build();

        PartyUser saved = partyUserRepository.save(newPu);

        partyAuditService.logEvent(party.getId(), "USER_ASSOCIATED",
                "User associated with party: " + userSummary.getUsername() + " as " + request.getRelationCode(),
                "PARTY_USER", saved.getReferenceId(), "SYSTEM", "REST_API", null, saved, List.of("all"));

        return mapToResponse(saved, party.getReferenceId(), userSummary.getUsername(), userSummary.getEmail());
    }

    @Override
    @Transactional
    public PartyUserResponse unassociateUser(UnassociatePartyUserRequest request) {
        log.info("Unassociating user {} from party {}", request.getUserReferenceId(), request.getPartyReferenceId());

        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        IdentityUserSummary userSummary = identityClient.getUserByReferenceId(request.getUserReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("IAM User not found: " + request.getUserReferenceId()));

        List<PartyUser> userAssocs = partyUserRepository.findByPartyId(party.getId()).stream()
                .filter(pu -> userSummary.getReferenceId().equals(pu.getUserReferenceId()))
                .filter(pu -> request.getRelationCode() == null || request.getRelationCode().equalsIgnoreCase(pu.getRelationCode()))
                .toList();

        if (userAssocs.isEmpty()) {
            throw new PartyNotFoundException("No active user association found for this party.");
        }

        PartyUser pu = userAssocs.get(0);
        partyUserRepository.updateStatus(pu.getId(), "INACTIVE", "INACTV", pu.getVersion());
        pu.setActiveCode("INACTV");
        pu.setStatusCode("INACTIVE");

        partyAuditService.logEvent(party.getId(), "USER_UNASSOCIATED", "Party user unassociated",
                "PARTY_USER", pu.getReferenceId(), "SYSTEM", "REST_API", null, pu, List.of("activeCode", "statusCode"));

        return mapToResponse(pu, party.getReferenceId(), userSummary.getUsername(), userSummary.getEmail());
    }

    @Override
    public List<PartyUserResponse> getPartyUsers(String partyReferenceId) {
        Party party = partyRepository.findByReferenceId(partyReferenceId)
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + partyReferenceId));

        return partyUserRepository.findByPartyId(party.getId()).stream()
                .map(pu -> {
                    String username = "user_" + pu.getUserReferenceId();
                    String email = null;
                    try {
                        Optional<IdentityUserSummary> opt = identityClient.getUserByReferenceId(pu.getUserReferenceId());
                        if (opt.isPresent()) {
                            username = opt.get().getUsername();
                            email = opt.get().getEmail();
                        }
                    } catch (Exception ignored) {}
                    return mapToResponse(pu, partyReferenceId, username, email);
                })
                .toList();
    }

    @Override
    public PageResult<PartyUserResponse> searchPartyUsers(PartyUserSearchRequest request) {
        Long partyId = null;
        if (request.getPartyReferenceId() != null && !request.getPartyReferenceId().isBlank()) {
            Optional<Party> p = partyRepository.findByReferenceId(request.getPartyReferenceId());
            if (p.isPresent()) {
                partyId = p.get().getId();
            } else {
                return new PageResult<>(List.of(), request.getPage(), request.getSize(), 0L);
            }
        }

        PageResult<PartyUser> result = partyUserRepository.search(request, partyId);
        List<PartyUserResponse> dtos = result.getContent().stream()
                .map(pu -> {
                    String partyRef = request.getPartyReferenceId();
                    if (partyRef == null) {
                        partyRef = partyRepository.findById(pu.getPartyId()).map(Party::getReferenceId).orElse(null);
                    }
                    return mapToResponse(pu, partyRef, "user_" + pu.getUserReferenceId(), null);
                })
                .toList();

        return new PageResult<>(dtos, result.getPage(), result.getSize(), result.getTotalElements());
    }

    private PartyUserResponse mapToResponse(PartyUser pu, String partyReferenceId, String username, String email) {
        return PartyUserResponse.builder()
                .referenceId(pu.getReferenceId())
                .partyReferenceId(partyReferenceId)
                .userId(pu.getUserId())
                .userReferenceId(pu.getUserReferenceId())
                .username(username)
                .userEmail(email)
                .relationCode(pu.getRelationCode())
                .statusCode(pu.getStatusCode())
                .activeCode(pu.getActiveCode())
                .createdAt(pu.getCreatedAt())
                .updatedAt(pu.getUpdatedAt())
                .build();
    }
}
