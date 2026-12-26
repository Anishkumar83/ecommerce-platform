package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.dto.request.DeletePartyContactRequest;
import com.ecommerce.platform.party.dto.request.PartyContactSearchRequest;
import com.ecommerce.platform.party.dto.request.SavePartyContactRequest;
import com.ecommerce.platform.party.dto.response.PartyContactResponse;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.repository.PartyContactRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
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
public class PartyContactServiceImpl implements PartyContactService {

    private PartyRepository partyRepository;
    private PartyContactRepository partyContactRepository;
    private PartyAuditService partyAuditService;

    @Override
    @Transactional
    public PartyContactResponse saveContact(SavePartyContactRequest request) {
        log.info("Saving contact for party {}", request.getPartyReferenceId());

        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        boolean isPrimary = Boolean.TRUE.equals(request.getIsPrimary());
        if (isPrimary) {
            partyContactRepository.resetPrimaryForType(party.getId(), request.getContactType());
        }

        PartyContact contact;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            contact = partyContactRepository.findByReferenceId(request.getReferenceId())
                    .filter(existing -> party.getId().equals(existing.getPartyId()))
                    .orElseThrow(() -> new PartyNotFoundException("Contact not found: " + request.getReferenceId()));
            contact.setContactType(request.getContactType());
            contact.setContactValue(request.getContactValue());
            contact.setIsPrimary(isPrimary);
            if (request.getIsVerified() != null) {
                contact.setIsVerified(request.getIsVerified());
            }
            partyContactRepository.update(contact);

            partyAuditService.logEvent(party.getId(), "CONTACT_UPDATED", "Party contact updated",
                    "PARTY_CONTACT", contact.getReferenceId(), "SYSTEM", "REST_API", null, contact, List.of("all"));
        } else {
            contact = PartyContact.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_CONTACT))
                    .partyId(party.getId())
                    .contactType(request.getContactType())
                    .contactValue(request.getContactValue())
                    .isPrimary(isPrimary)
                    .isVerified(Boolean.TRUE.equals(request.getIsVerified()))
                    .statusCode("ACTIVE")
                    .activeCode("ACTV")
                    .version(0L)
                    .build();
            contact = partyContactRepository.save(contact);

            partyAuditService.logEvent(party.getId(), "CONTACT_CREATED", "Party contact created",
                    "PARTY_CONTACT", contact.getReferenceId(), "SYSTEM", "REST_API", null, contact, List.of("all"));
        }

        return mapToResponse(contact, party.getReferenceId());
    }

    @Override
    @Transactional
    public void deleteContact(DeletePartyContactRequest request) {
        log.info("Deleting contact {}", request.getReferenceId());

        PartyContact contact = partyContactRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Contact not found: " + request.getReferenceId()));

        partyContactRepository.delete(contact.getId(), contact.getVersion());

        partyAuditService.logEvent(contact.getPartyId(), "CONTACT_DELETED", "Party contact deactivated",
                "PARTY_CONTACT", contact.getReferenceId(), "SYSTEM", "REST_API", null, null, List.of("activeCode"));
    }

    @Override
    public List<PartyContactResponse> getPartyContacts(String partyReferenceId) {
        Party party = partyRepository.findByReferenceId(partyReferenceId)
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + partyReferenceId));

        return partyContactRepository.findByPartyId(party.getId()).stream()
                .map(c -> mapToResponse(c, partyReferenceId))
                .toList();
    }

    @Override
    public PageResult<PartyContactResponse> searchPartyContacts(PartyContactSearchRequest request) {
        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        PageResult<PartyContact> result = partyContactRepository.search(request, party.getId());
        List<PartyContactResponse> dtos = result.getContent().stream()
                .map(c -> mapToResponse(c, request.getPartyReferenceId()))
                .toList();

        return new PageResult<>(dtos, result.getPage(), result.getSize(), result.getTotalElements());
    }

    private PartyContactResponse mapToResponse(PartyContact c, String partyReferenceId) {
        return PartyContactResponse.builder()
                .referenceId(c.getReferenceId())
                .partyReferenceId(partyReferenceId)
                .contactType(c.getContactType())
                .contactValue(c.getContactValue())
                .isPrimary(c.getIsPrimary())
                .isVerified(c.getIsVerified())
                .statusCode(c.getStatusCode())
                .activeCode(c.getActiveCode())
                .createdAt(c.getCreatedAt())
                .updatedAt(c.getUpdatedAt())
                .build();
    }
}
