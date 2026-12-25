package com.ecommerce.platform.party.client;

import java.util.Optional;

public interface IdentityClient {

    Optional<IdentityUserSummary> getUserByReferenceId(String userReferenceId);

    boolean validateUserActive(String userReferenceId);
}
