package com.ecommerce.platform.product.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Comparator;
import java.util.List;

/** Where a seller delivers. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SellerDelivery {

    /** @param pin true for a PIN code or the beginning of one, false for a state */
    public record Rule(boolean pin, String place, boolean allowed) {
    }

    private Long id;
    private String sellerPartyReferenceId;
    private boolean allIndia;
    private List<Rule> rules;
    private Long version;

    /** The most precise rule wins: the longest matching PIN, then the state, then the country. */
    public boolean covers(Pincode to) {
        return rules.stream().filter(r -> r.pin() && to.pincode().startsWith(r.place())).max(Comparator.comparingInt(r -> r.place().length()))
                .or(() -> rules.stream().filter(r -> !r.pin() && r.place().equals(to.state())).findFirst())
                .map(Rule::allowed).orElse(allIndia);
    }
}
