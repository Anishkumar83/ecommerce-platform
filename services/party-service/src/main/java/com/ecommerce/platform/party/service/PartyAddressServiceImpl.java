package com.ecommerce.platform.party.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.constants.ReferenceIdPrefix;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyAddress;
import com.ecommerce.platform.party.dto.request.DeletePartyAddressRequest;
import com.ecommerce.platform.party.dto.request.PartyAddressSearchRequest;
import com.ecommerce.platform.party.dto.request.SavePartyAddressRequest;
import com.ecommerce.platform.party.dto.response.PartyAddressResponse;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.repository.PartyAddressRepository;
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
public class PartyAddressServiceImpl implements PartyAddressService {

    private PartyRepository partyRepository;
    private PartyAddressRepository partyAddressRepository;
    private PartyAuditService partyAuditService;

    @Override
    @Transactional
    public PartyAddressResponse saveAddress(SavePartyAddressRequest request) {
        log.info("Saving address for party {}", request.getPartyReferenceId());

        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        boolean isPrimary = Boolean.TRUE.equals(request.getIsPrimary());
        if (isPrimary) {
            partyAddressRepository.resetPrimaryForType(party.getId(), request.getAddressType());
        }

        PartyAddress address;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            address = partyAddressRepository.findByReferenceId(request.getReferenceId())
                    .filter(existing -> party.getId().equals(existing.getPartyId()))
                    .orElseThrow(() -> new PartyNotFoundException("Address not found: " + request.getReferenceId()));
            address.setAddressType(request.getAddressType());
            address.setAddressLine1(request.getAddressLine1());
            address.setAddressLine2(request.getAddressLine2());
            address.setCity(request.getCity());
            address.setState(request.getState());
            address.setPostalCode(request.getPostalCode());
            address.setCountryCode(request.getCountryCode());
            address.setIsPrimary(isPrimary);
            partyAddressRepository.update(address);

            partyAuditService.logEvent(party.getId(), "ADDRESS_UPDATED", "Party address updated",
                    "PARTY_ADDRESS", address.getReferenceId(), "SYSTEM", "REST_API", null, address, List.of("all"));
        } else {
            address = PartyAddress.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PARTY_ADDRESS))
                    .partyId(party.getId())
                    .addressType(request.getAddressType())
                    .addressLine1(request.getAddressLine1())
                    .addressLine2(request.getAddressLine2())
                    .city(request.getCity())
                    .state(request.getState())
                    .postalCode(request.getPostalCode())
                    .countryCode(request.getCountryCode())
                    .isPrimary(isPrimary)
                    .statusCode("ACTIVE")
                    .activeCode("ACTV")
                    .version(0L)
                    .build();
            address = partyAddressRepository.save(address);

            partyAuditService.logEvent(party.getId(), "ADDRESS_CREATED", "Party address created",
                    "PARTY_ADDRESS", address.getReferenceId(), "SYSTEM", "REST_API", null, address, List.of("all"));
        }

        return mapToResponse(address, party.getReferenceId());
    }

    @Override
    @Transactional
    public void deleteAddress(DeletePartyAddressRequest request) {
        log.info("Deleting address {}", request.getReferenceId());

        PartyAddress address = partyAddressRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Address not found: " + request.getReferenceId()));

        partyAddressRepository.delete(address.getId(), address.getVersion());

        partyAuditService.logEvent(address.getPartyId(), "ADDRESS_DELETED", "Party address deactivated",
                "PARTY_ADDRESS", address.getReferenceId(), "SYSTEM", "REST_API", null, null, List.of("activeCode"));
    }

    @Override
    public List<PartyAddressResponse> getPartyAddresses(String partyReferenceId) {
        Party party = partyRepository.findByReferenceId(partyReferenceId)
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + partyReferenceId));

        return partyAddressRepository.findByPartyId(party.getId()).stream()
                .map(a -> mapToResponse(a, partyReferenceId))
                .toList();
    }

    @Override
    public PageResult<PartyAddressResponse> searchPartyAddresses(PartyAddressSearchRequest request) {
        Party party = partyRepository.findByReferenceId(request.getPartyReferenceId())
                .orElseThrow(() -> new PartyNotFoundException("Party not found: " + request.getPartyReferenceId()));

        PageResult<PartyAddress> result = partyAddressRepository.search(request, party.getId());
        List<PartyAddressResponse> dtos = result.getContent().stream()
                .map(a -> mapToResponse(a, request.getPartyReferenceId()))
                .toList();

        return new PageResult<>(dtos, result.getPage(), result.getSize(), result.getTotalElements());
    }

    private PartyAddressResponse mapToResponse(PartyAddress a, String partyReferenceId) {
        return PartyAddressResponse.builder()
                .referenceId(a.getReferenceId())
                .partyReferenceId(partyReferenceId)
                .addressType(a.getAddressType())
                .addressLine1(a.getAddressLine1())
                .addressLine2(a.getAddressLine2())
                .city(a.getCity())
                .state(a.getState())
                .postalCode(a.getPostalCode())
                .countryCode(a.getCountryCode())
                .isPrimary(a.getIsPrimary())
                .statusCode(a.getStatusCode())
                .activeCode(a.getActiveCode())
                .createdAt(a.getCreatedAt())
                .updatedAt(a.getUpdatedAt())
                .build();
    }
}
