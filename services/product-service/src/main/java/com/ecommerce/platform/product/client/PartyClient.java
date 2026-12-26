package com.ecommerce.platform.product.client;

import com.ecommerce.platform.product.dto.response.SellerResponse;

import java.util.List;
import java.util.Optional;

/** Asks party-service about sellers, as the current caller, so its rules on who sees whom apply here too. */
public interface PartyClient {

    /** Sellers the caller may see: their own for a seller, any for staff. */
    List<SellerResponse> findSellers(String query);

    Optional<SellerResponse> findSeller(String partyReferenceId);
}
