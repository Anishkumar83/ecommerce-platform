package com.ecommerce.platform.party.security;

import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.domain.PartyAddress;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.repository.PartyAddressRepository;
import com.ecommerce.platform.party.repository.PartyContactRepository;
import com.ecommerce.platform.party.repository.PartyRepository;
import com.ecommerce.platform.party.repository.PartyUserRepository;
import com.ecommerce.platform.web.security.AccessDeniedException;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Decides which parties a caller may touch. Holding PARTY_READ says what kind of thing someone may
 * do; this says to whom. Staff hold PARTY_ALL. Everyone else, such as sellers, partners and
 * customers, reaches only the parties their own login is linked to.
 */
@Setter
@NoArgsConstructor
public class PartyAccess {

    private static final String ALL_PARTIES = "PARTY_ALL";

    private PartyRepository partyRepository;
    private PartyUserRepository partyUserRepository;
    private PartyAddressRepository partyAddressRepository;
    private PartyContactRepository partyContactRepository;

    public boolean isStaff() {
        return Caller.current().has(ALL_PARTIES);
    }

    /** The user a list has to be limited to, or null for staff, who see every party. */
    public String limitedToUser() {
        if (isStaff()) {
            return null;
        }
        String user = Caller.current().userReferenceId();
        if (user == null) {
            throw denied();
        }
        return user;
    }

    public boolean isSelf(String userReferenceId) {
        return userReferenceId != null && userReferenceId.equals(Caller.current().userReferenceId());
    }

    /** The answer is the same for a party that does not exist, so references cannot be guessed. */
    public void requireParty(String partyReferenceId) {
        if (!isStaff() && !isLinked(partyReferenceId)) {
            throw denied();
        }
    }

    public void requireEitherParty(String first, String second) {
        if (!isStaff() && !isLinked(first) && !isLinked(second)) {
            throw denied();
        }
    }

    public void requireAddress(String addressReferenceId) {
        if (!isStaff()) {
            requirePartyId(partyAddressRepository.findByReferenceId(addressReferenceId).map(PartyAddress::getPartyId).orElse(null));
        }
    }

    public void requireContact(String contactReferenceId) {
        if (!isStaff()) {
            requirePartyId(partyContactRepository.findByReferenceId(contactReferenceId).map(PartyContact::getPartyId).orElse(null));
        }
    }

    private void requirePartyId(Long partyId) {
        requireParty(partyId == null ? null : partyRepository.findById(partyId).map(Party::getReferenceId).orElse(null));
    }

    private boolean isLinked(String partyReferenceId) {
        String user = Caller.current().userReferenceId();
        return user != null && partyReferenceId != null && partyUserRepository.isLinked(user, partyReferenceId.trim());
    }

    private static AccessDeniedException denied() {
        return new AccessDeniedException("You can only work with people and organizations linked to your account.");
    }
}
