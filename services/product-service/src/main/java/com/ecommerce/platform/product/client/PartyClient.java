package com.ecommerce.platform.product.client;

import com.ecommerce.platform.product.dto.response.SellerResponse;

import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Asks party-service about sellers, as the current caller, so its rules on who sees whom apply here too. */
public interface PartyClient {

    /** Sellers the caller may see: their own for a seller, any for staff. */
    List<SellerResponse> findSellers(String query);

    /** References of sellers who may trade, for the shop. Asked as this service and remembered for a minute. */
    Set<String> findActiveSellers();

    Optional<SellerResponse> findSeller(String partyReferenceId);
}
