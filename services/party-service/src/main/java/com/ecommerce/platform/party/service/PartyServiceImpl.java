package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.dto.request.AssignPartyRoleRequest;
import com.ecommerce.platform.party.dto.request.AssociatePartyUserRequest;
import com.ecommerce.platform.party.dto.request.CreatePartyRequest;
import com.ecommerce.platform.party.dto.request.PartyDetailRequest;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
import com.ecommerce.platform.party.dto.request.PartyStatusRequest;
import com.ecommerce.platform.party.dto.request.SavePartyAddressRequest;
import com.ecommerce.platform.party.dto.request.SavePartyContactRequest;
import com.ecommerce.platform.party.dto.request.UpdatePartyRequest;
import com.ecommerce.platform.party.dto.response.PartyAddressResponse;
import com.ecommerce.platform.party.dto.response.PartyContactResponse;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.dto.response.PartyRoleResponse;
import com.ecommerce.platform.party.dto.response.PartyStatsResponse;
import com.ecommerce.platform.party.dto.response.PartySummaryResponse;
import com.ecommerce.platform.party.dto.response.PartyUserResponse;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyRoleRepository;
import com.ecommerce.platform.party.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Setter
@NoArgsConstructor
public class PartyServiceImpl implements PartyService {

    private PartyRepository partyRepository;
    private PartyRoleRepository partyRoleRepository;
    private PartyRoleService partyRoleService;
    private PartyUserService partyUserService;
    private PartyAddressService partyAddressService;
    private PartyContactService partyContactService;
    private PartyAuditService partyAuditService;

    @Override
    @Transactional
    public PartyResponse createParty(CreatePartyRequest request) {
        log.info("Creating party: name='{}', type='{}'", request.getDisplayName(), request.getTypeCode());

        String referenceId = ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY);
        Party party = Party.builder()
                .referenceId(referenceId)
                .typeCode(request.getTypeCode().toUpperCase())
                .displayName(request.getDisplayName())
                .legalName(request.getLegalName() != null ? request.getLegalName() : request.getDisplayName())
                .statusCode("DRAFT")
                .activeCode("ACTV")
                .kycStatus("PENDING")
                .workflowStep("BASIC_INFO")
                .version(0L)
                .build();

        Party saved = partyRepository.save(party);

        // Assign initial roles if specified
        if (request.getInitialRoles() != null && !request.getInitialRoles().isEmpty()) {
            for (String roleCode : request.getInitialRoles()) {
                if (roleCode != null && !roleCode.isBlank()) {
                    partyRoleService.assignRole(AssignPartyRoleRequest.builder()
                            .partyReferenceId(saved.getReferenceId())
                            .roleCode(roleCode.toUpperCase())
                            .build());
                }
            }
        }

        // Add initial contact if provided
        if (request.getPrimaryEmail() != null && !request.getPrimaryEmail().isBlank()) {
            partyContactService.saveContact(SavePartyContactRequest.builder()
                    .partyReferenceId(saved.getReferenceId())
                    .contactType("EMAIL")
                    .contactValue(request.getPrimaryEmail())
                    .isPrimary(true)
                    .isVerified(false)
                    .build());
        }
        if (request.getPrimaryPhone() != null && !request.getPrimaryPhone().isBlank()) {
            partyContactService.saveContact(SavePartyContactRequest.builder()
                    .partyReferenceId(saved.getReferenceId())
                    .contactType("PHONE")
                    .contactValue(request.getPrimaryPhone())
                    .isPrimary(true)
                    .isVerified(false)
                    .build());
        }

        // Add initial address if provided
        if (request.getAddressLine1() != null && !request.getAddressLine1().isBlank()) {
            String addrType = request.getAddressType() != null ? request.getAddressType().toUpperCase() : "BUSINESS";
            partyAddressService.saveAddress(SavePartyAddressRequest.builder()
                    .partyReferenceId(saved.getReferenceId())
                    .addressType(addrType)
                    .addressLine1(request.getAddressLine1())
                    .addressLine2(request.getAddressLine2())
                    .city(request.getCity() != null ? request.getCity() : "N/A")
                    .state(request.getState())
                    .postalCode(request.getPostalCode() != null ? request.getPostalCode() : "00000")
                    .countryCode(request.getCountryCode() != null ? request.getCountryCode() : "USA")
                    .isPrimary(true)
                    .build());
        }

        // Associate user if provided
        if (request.getUserReferenceId() != null && !request.getUserReferenceId().isBlank()) {
            String rel = request.getUserRelationCode() != null ? request.getUserRelationCode().toUpperCase() : "OWNER";
            partyUserService.associateUser(AssociatePartyUserRequest.builder()
                    .partyReferenceId(saved.getReferenceId())
                    .userReferenceId(request.getUserReferenceId())
                    .relationCode(rel)
                    .build());
        }

        // Audit party creation
        partyAuditService.logEvent(saved.getId(), "PARTY_CREATED",
                "Party created: " + saved.getDisplayName() + " (" + saved.getTypeCode() + ")",
                "PARTY", saved.getReferenceId(), "SYSTEM", "REST_API", null, saved, List.of("all"));

        // If autoActivate is requested, activate directly
        if (Boolean.TRUE.equals(request.getAutoActivate())) {
            partyRepository.updateStatus(saved.getId(), "ACTIVE", "ACTV", saved.getVersion());
            partyRepository.updateWorkflowStep(saved.getId(), "COMPLETED", "SKIPPED", saved.getVersion() + 1);
        }

        return getPartyDetail(PartyDetailRequest.builder().referenceId(saved.getReferenceId()).build());
    }

    @Override
    @Transactional
    public PartyResponse updateParty(UpdatePartyRequest request) {
        log.info("Updating party basic info: ref={}", request.getReferenceId());

        Party party = partyRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getReferenceId()));

        party.setDisplayName(request.getDisplayName());
        if (request.getLegalName() != null) {
            party.setLegalName(request.getLegalName());
        }
        party.setVersion(request.getVersion());

        int updated = partyRepository.update(party);
        if (updated == 0) {
            throw new OptimisticLockException("Party was updated by another transaction.");
        }

        partyAuditService.logEvent(party.getId(), "PARTY_UPDATED", "Party basic information updated",
                "PARTY", party.getReferenceId(), "SYSTEM", "REST_API", null, party, List.of("displayName", "legalName"));

        return getPartyDetail(PartyDetailRequest.builder().referenceId(party.getReferenceId()).build());
    }

    @Override
    @Transactional
    public PartyResponse updateStatus(PartyStatusRequest request) {
        log.info("Updating party status: ref={}, status={}", request.getReferenceId(), request.getStatusCode());

        Party party = partyRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getReferenceId()));

        String activeCode = "TERMINATED".equalsIgnoreCase(request.getStatusCode()) ? "INACTV" : party.getActiveCode();

        int updated = partyRepository.updateStatus(party.getId(), request.getStatusCode(), activeCode, request.getVersion());
        if (updated == 0) {
            throw new OptimisticLockException("Party was updated by another transaction.");
        }

        partyAuditService.logEvent(party.getId(), "PARTY_STATUS_CHANGED",
                "Party status changed to " + request.getStatusCode() + (request.getReason() != null ? " (" + request.getReason() + ")" : ""),
                "PARTY", party.getReferenceId(), "SYSTEM", "REST_API", null,
                Map.of("status", request.getStatusCode(), "reason", request.getReason() != null ? request.getReason() : ""),
                List.of("statusCode", "activeCode"));

        return getPartyDetail(PartyDetailRequest.builder().referenceId(party.getReferenceId()).build());
    }

    @Override
    public PartyResponse getPartyDetail(PartyDetailRequest request) {
        Party party = partyRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getReferenceId()));

        List<PartyRoleResponse> roles = partyRoleService.getPartyRoles(party.getReferenceId());
        List<PartyUserResponse> users = partyUserService.getPartyUsers(party.getReferenceId());
        List<PartyAddressResponse> addresses = partyAddressService.getPartyAddresses(party.getReferenceId());
        List<PartyContactResponse> contacts = partyContactService.getPartyContacts(party.getReferenceId());

        return PartyResponse.builder()
                .referenceId(party.getReferenceId())
                .typeCode(party.getTypeCode())
                .displayName(party.getDisplayName())
                .legalName(party.getLegalName())
                .statusCode(party.getStatusCode())
                .activeCode(party.getActiveCode())
                .kycStatus(party.getKycStatus())
                .workflowStep(party.getWorkflowStep())
                .version(party.getVersion())
                .createdAt(party.getCreatedAt())
                .updatedAt(party.getUpdatedAt())
                .createdBy(party.getCreatedBy())
                .updatedBy(party.getUpdatedBy())
                .roles(roles)
                .users(users)
                .addresses(addresses)
                .contacts(contacts)
                .build();
    }

    @Override
    public PageResult<PartySummaryResponse> searchParties(PartySearchRequest request) {
        PageResult<Party> pageResult = partyRepository.search(request);
        List<PartySummaryResponse> summaries = pageResult.getContent().stream()
                .map(p -> {
                    List<String> roleCodes = partyRoleRepository.findActiveByPartyId(p.getId()).stream()
                            .map(PartyRole::getRoleCode)
                            .toList();

                    return PartySummaryResponse.builder()
                            .referenceId(p.getReferenceId())
                            .typeCode(p.getTypeCode())
                            .displayName(p.getDisplayName())
                            .legalName(p.getLegalName())
                            .statusCode(p.getStatusCode())
                            .activeCode(p.getActiveCode())
                            .kycStatus(p.getKycStatus())
                            .workflowStep(p.getWorkflowStep())
                            .roleCodes(roleCodes)
                            .createdAt(p.getCreatedAt())
                            .updatedAt(p.getUpdatedAt())
                            .build();
                })
                .toList();

        return new PageResult<>(summaries, pageResult.getPage(), pageResult.getSize(), pageResult.getTotalElements());
    }

    @Override
    public PartyStatsResponse getPartyStats() {
        long total = partyRepository.countTotalParties();
        long persons = partyRepository.countByTypeCode("PERSON");
        long entities = partyRepository.countByTypeCode("ENTITY");
        long active = partyRepository.countByActiveCode("ACTV");
        long kycPending = partyRepository.countByStatusCode("KYC_PENDING");
        long draft = partyRepository.countByStatusCode("DRAFT");

        Map<String, Long> roleDist = partyRoleRepository.getRoleDistribution();

        Map<String, Long> statusDist = new HashMap<>();
        statusDist.put("ACTIVE", partyRepository.countByStatusCode("ACTIVE"));
        statusDist.put("KYC_PENDING", kycPending);
        statusDist.put("VERIFIED", partyRepository.countByStatusCode("VERIFIED"));
        statusDist.put("DRAFT", draft);
        statusDist.put("SUSPENDED", partyRepository.countByStatusCode("SUSPENDED"));
        statusDist.put("TERMINATED", partyRepository.countByStatusCode("TERMINATED"));

        return PartyStatsResponse.builder()
                .totalParties(total)
                .totalPersons(persons)
                .totalEntities(entities)
                .totalActive(active)
                .pendingKyc(kycPending)
                .draftParties(draft)
                .roleDistribution(roleDist)
                .statusDistribution(statusDist)
                .dailyGrowth(partyRepository.getDailyGrowth())
                .build();
    }
}
